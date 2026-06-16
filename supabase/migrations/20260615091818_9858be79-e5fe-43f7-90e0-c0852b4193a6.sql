
-- Extensions
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;

-- =========================================================
-- smtp_settings (singleton row, admin-only)
-- =========================================================
CREATE TABLE public.smtp_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  host text NOT NULL DEFAULT '',
  port integer NOT NULL DEFAULT 587,
  username text NOT NULL DEFAULT '',
  password text NOT NULL DEFAULT '',
  encryption text NOT NULL DEFAULT 'tls', -- 'ssl' | 'tls' | 'none'
  from_email text NOT NULL DEFAULT '',
  from_name text NOT NULL DEFAULT '',
  reply_to text NOT NULL DEFAULT '',
  enabled boolean NOT NULL DEFAULT false,
  is_singleton boolean NOT NULL DEFAULT true UNIQUE,
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT smtp_settings_encryption_chk CHECK (encryption IN ('ssl','tls','none'))
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.smtp_settings TO authenticated;
GRANT ALL ON public.smtp_settings TO service_role;
ALTER TABLE public.smtp_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins read smtp_settings" ON public.smtp_settings
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins insert smtp_settings" ON public.smtp_settings
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins update smtp_settings" ON public.smtp_settings
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER smtp_settings_set_updated_at
BEFORE UPDATE ON public.smtp_settings
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.smtp_settings (host, username, password, from_email, from_name)
VALUES ('', '', '', '', '') ON CONFLICT DO NOTHING;

-- =========================================================
-- email_outbox (queue)
-- =========================================================
CREATE TABLE public.email_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient text NOT NULL,
  template_key text NOT NULL,
  subject text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'pending', -- pending|processing|sent|failed
  attempts integer NOT NULL DEFAULT 0,
  last_error text,
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX email_outbox_pending_idx ON public.email_outbox(status, next_attempt_at);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.email_outbox TO authenticated;
GRANT ALL ON public.email_outbox TO service_role;
ALTER TABLE public.email_outbox ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins read email_outbox" ON public.email_outbox
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER email_outbox_set_updated_at
BEFORE UPDATE ON public.email_outbox
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =========================================================
-- email_logs
-- =========================================================
CREATE TABLE public.email_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  outbox_id uuid,
  recipient text NOT NULL,
  template_key text NOT NULL,
  subject text NOT NULL,
  status text NOT NULL, -- sent|failed
  error text,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX email_logs_created_idx ON public.email_logs(created_at DESC);

GRANT SELECT ON public.email_logs TO authenticated;
GRANT ALL ON public.email_logs TO service_role;
ALTER TABLE public.email_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read email_logs" ON public.email_logs
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

-- =========================================================
-- password_reset_tokens
-- =========================================================
CREATE TABLE public.password_reset_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  email text NOT NULL,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX password_reset_tokens_user_idx ON public.password_reset_tokens(user_id);

GRANT ALL ON public.password_reset_tokens TO service_role;
ALTER TABLE public.password_reset_tokens ENABLE ROW LEVEL SECURITY;
-- No policies → only service role (used inside edge functions) can read/write.

-- =========================================================
-- Enqueue helper
-- =========================================================
CREATE OR REPLACE FUNCTION public.enqueue_email(
  _recipient text,
  _template_key text,
  _subject text,
  _payload jsonb
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _id uuid;
BEGIN
  IF _recipient IS NULL OR _recipient = '' THEN RETURN NULL; END IF;
  INSERT INTO public.email_outbox(recipient, template_key, subject, payload)
  VALUES (_recipient, _template_key, _subject, COALESCE(_payload, '{}'::jsonb))
  RETURNING id INTO _id;
  RETURN _id;
END;
$$;

-- =========================================================
-- Event triggers (enqueue emails for the 15 event types)
-- =========================================================

-- Welcome email + email verification reminder on signup (profiles is inserted via handle_new_user)
CREATE OR REPLACE FUNCTION public.email_on_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _email text;
BEGIN
  SELECT email INTO _email FROM auth.users WHERE id = NEW.user_id;
  IF _email IS NOT NULL THEN
    PERFORM public.enqueue_email(
      _email, 'welcome', 'Welcome to Aura',
      jsonb_build_object('display_name', NEW.display_name, 'user_code', NEW.user_code, 'email', _email)
    );
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER profiles_email_welcome
AFTER INSERT ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.email_on_new_user();

-- Deposits
CREATE OR REPLACE FUNCTION public.email_on_deposit_created()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _email text;
BEGIN
  SELECT email INTO _email FROM auth.users WHERE id = NEW.user_id;
  IF _email IS NOT NULL THEN
    PERFORM public.enqueue_email(
      _email, 'deposit_submitted', 'Deposit request received',
      jsonb_build_object('amount', NEW.amount, 'email', _email)
    );
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER deposits_email_created
AFTER INSERT ON public.deposits
FOR EACH ROW EXECUTE FUNCTION public.email_on_deposit_created();

CREATE OR REPLACE FUNCTION public.email_on_deposit_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _email text; _key text; _subj text;
BEGIN
  IF NEW.status = OLD.status THEN RETURN NEW; END IF;
  IF NEW.status NOT IN ('approved','rejected') THEN RETURN NEW; END IF;
  SELECT email INTO _email FROM auth.users WHERE id = NEW.user_id;
  IF _email IS NULL THEN RETURN NEW; END IF;
  IF NEW.status = 'approved' THEN _key := 'deposit_approved'; _subj := 'Deposit approved';
  ELSE _key := 'deposit_rejected'; _subj := 'Deposit rejected'; END IF;
  PERFORM public.enqueue_email(_email, _key, _subj,
    jsonb_build_object('amount', NEW.amount, 'note', NEW.admin_note, 'email', _email));
  RETURN NEW;
END;
$$;
CREATE TRIGGER deposits_email_status
AFTER UPDATE ON public.deposits
FOR EACH ROW EXECUTE FUNCTION public.email_on_deposit_status();

-- Withdrawals
CREATE OR REPLACE FUNCTION public.email_on_withdrawal_created()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _email text;
BEGIN
  SELECT email INTO _email FROM auth.users WHERE id = NEW.user_id;
  IF _email IS NOT NULL THEN
    PERFORM public.enqueue_email(_email, 'withdrawal_submitted', 'Withdrawal request received',
      jsonb_build_object('amount', NEW.amount, 'wallet_address', NEW.wallet_address, 'email', _email));
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER withdrawals_email_created
AFTER INSERT ON public.withdrawals
FOR EACH ROW EXECUTE FUNCTION public.email_on_withdrawal_created();

CREATE OR REPLACE FUNCTION public.email_on_withdrawal_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _email text; _key text; _subj text;
BEGIN
  IF NEW.status = OLD.status THEN RETURN NEW; END IF;
  IF NEW.status NOT IN ('approved','rejected') THEN RETURN NEW; END IF;
  SELECT email INTO _email FROM auth.users WHERE id = NEW.user_id;
  IF _email IS NULL THEN RETURN NEW; END IF;
  IF NEW.status = 'approved' THEN _key := 'withdrawal_approved'; _subj := 'Withdrawal approved';
  ELSE _key := 'withdrawal_rejected'; _subj := 'Withdrawal rejected'; END IF;
  PERFORM public.enqueue_email(_email, _key, _subj,
    jsonb_build_object('amount', NEW.amount, 'wallet_address', NEW.wallet_address, 'note', NEW.admin_note, 'email', _email));
  RETURN NEW;
END;
$$;
CREATE TRIGGER withdrawals_email_status
AFTER UPDATE ON public.withdrawals
FOR EACH ROW EXECUTE FUNCTION public.email_on_withdrawal_status();

-- Tiers / cycles
CREATE OR REPLACE FUNCTION public.email_on_cycle_created()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _email text;
BEGIN
  IF NEW.status <> 'pending' THEN RETURN NEW; END IF;
  SELECT email INTO _email FROM auth.users WHERE id = NEW.user_id;
  IF _email IS NOT NULL THEN
    PERFORM public.enqueue_email(_email, 'tier_submitted', 'Tier activation submitted',
      jsonb_build_object('tier_id', NEW.tier_id, 'amount', NEW.investment_amount, 'email', _email));
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER cycles_email_created
AFTER INSERT ON public.user_cycles
FOR EACH ROW EXECUTE FUNCTION public.email_on_cycle_created();

CREATE OR REPLACE FUNCTION public.email_on_cycle_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _email text; _key text; _subj text;
BEGIN
  IF NEW.status = OLD.status THEN RETURN NEW; END IF;
  SELECT email INTO _email FROM auth.users WHERE id = NEW.user_id;
  IF _email IS NULL THEN RETURN NEW; END IF;
  IF NEW.status = 'active' THEN _key := 'tier_approved'; _subj := 'Tier activated';
  ELSIF NEW.status = 'rejected' THEN _key := 'tier_rejected'; _subj := 'Tier rejected';
  ELSIF NEW.status = 'completed' THEN _key := 'cycle_completed'; _subj := 'Cycle completed';
  ELSIF NEW.status = 'expired' THEN _key := 'plan_expired'; _subj := 'Plan expired';
  ELSE RETURN NEW; END IF;
  PERFORM public.enqueue_email(_email, _key, _subj,
    jsonb_build_object('tier_id', NEW.tier_id, 'amount', NEW.investment_amount, 'email', _email,
                       'reason', NEW.expired_reason));
  RETURN NEW;
END;
$$;
CREATE TRIGGER cycles_email_status
AFTER UPDATE ON public.user_cycles
FOR EACH ROW EXECUTE FUNCTION public.email_on_cycle_status();
