
-- 1) Update tiers
UPDATE public.tiers SET brand='Shein',      profit_percent=2,    min_capital=20,    max_capital=299     WHERE id='bronze';
UPDATE public.tiers SET brand='Temu',       profit_percent=3.5,  min_capital=300,   max_capital=599     WHERE id='silver';
UPDATE public.tiers SET brand='Walmart',    profit_percent=5,    min_capital=600,   max_capital=999     WHERE id='gold';
UPDATE public.tiers SET brand='Amazon',     profit_percent=15,   min_capital=1000,  max_capital=4999    WHERE id='platinum';
UPDATE public.tiers SET brand='AliExpress', profit_percent=28,   min_capital=5000,  max_capital=14999   WHERE id='diamond';
UPDATE public.tiers SET brand='Alibaba',    profit_percent=45,   min_capital=15000, max_capital=99999999 WHERE id='black';

-- 2) user_code on profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS user_code text UNIQUE;

CREATE OR REPLACE FUNCTION public.generate_user_code()
RETURNS text LANGUAGE plpgsql AS $$
DECLARE
  _code text;
  _exists boolean;
BEGIN
  LOOP
    _code := 'U-' || upper(substring(replace(gen_random_uuid()::text, '-', '') from 1 for 6));
    SELECT EXISTS(SELECT 1 FROM public.profiles WHERE user_code = _code) INTO _exists;
    IF NOT _exists THEN RETURN _code; END IF;
  END LOOP;
END;
$$;

-- Backfill
UPDATE public.profiles SET user_code = public.generate_user_code() WHERE user_code IS NULL;

-- Update handle_new_user and ensure_user_account to set user_code
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  INSERT INTO public.profiles (user_id, display_name, user_code)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.email), public.generate_user_code());
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.ensure_user_account()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  _user_id uuid := auth.uid();
  _display_name text;
BEGIN
  IF _user_id IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  _display_name := COALESCE(auth.jwt() -> 'user_metadata' ->> 'display_name', auth.jwt() ->> 'email', 'User');

  INSERT INTO public.profiles (user_id, display_name, user_code)
  VALUES (_user_id, _display_name, public.generate_user_code())
  ON CONFLICT (user_id) DO NOTHING;

  UPDATE public.profiles SET user_code = public.generate_user_code()
  WHERE user_id = _user_id AND user_code IS NULL;

  INSERT INTO public.user_roles (user_id, role) VALUES (_user_id, 'user')
  ON CONFLICT (user_id, role) DO NOTHING;

  INSERT INTO public.user_balances (user_id, balance) VALUES (_user_id, 0)
  ON CONFLICT (user_id) DO NOTHING;
END;
$$;

-- 3) Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'info',
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own notifications" ON public.notifications
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users update own notifications" ON public.notifications
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins manage all notifications" ON public.notifications
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id, created_at DESC);

ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER TABLE public.notifications REPLICA IDENTITY FULL;

-- 4) Triggers for deposit/withdrawal status notifications
CREATE OR REPLACE FUNCTION public.notify_deposit_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.status <> OLD.status AND NEW.status IN ('approved','rejected') THEN
    INSERT INTO public.notifications(user_id, title, message, type)
    VALUES (
      NEW.user_id,
      CASE WHEN NEW.status='approved' THEN 'Deposit Approved' ELSE 'Deposit Rejected' END,
      'Your deposit of $' || NEW.amount::text || ' has been ' || NEW.status || '.',
      CASE WHEN NEW.status='approved' THEN 'success' ELSE 'error' END
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_deposit_status ON public.deposits;
CREATE TRIGGER trg_notify_deposit_status AFTER UPDATE ON public.deposits
FOR EACH ROW EXECUTE FUNCTION public.notify_deposit_status();

CREATE OR REPLACE FUNCTION public.notify_withdrawal_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.status <> OLD.status AND NEW.status IN ('approved','rejected') THEN
    INSERT INTO public.notifications(user_id, title, message, type)
    VALUES (
      NEW.user_id,
      CASE WHEN NEW.status='approved' THEN 'Withdrawal Approved' ELSE 'Withdrawal Rejected' END,
      'Your withdrawal of $' || NEW.amount::text || ' has been ' || NEW.status || '.',
      CASE WHEN NEW.status='approved' THEN 'success' ELSE 'error' END
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_withdrawal_status ON public.withdrawals;
CREATE TRIGGER trg_notify_withdrawal_status AFTER UPDATE ON public.withdrawals
FOR EACH ROW EXECUTE FUNCTION public.notify_withdrawal_status();

-- Also notify when deposit/withdrawal is created
CREATE OR REPLACE FUNCTION public.notify_deposit_created()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  INSERT INTO public.notifications(user_id, title, message, type)
  VALUES (NEW.user_id, 'Deposit Submitted',
    'Your deposit request of $' || NEW.amount::text || ' is pending admin approval.', 'info');
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_notify_deposit_created ON public.deposits;
CREATE TRIGGER trg_notify_deposit_created AFTER INSERT ON public.deposits
FOR EACH ROW EXECUTE FUNCTION public.notify_deposit_created();

CREATE OR REPLACE FUNCTION public.notify_withdrawal_created()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  INSERT INTO public.notifications(user_id, title, message, type)
  VALUES (NEW.user_id, 'Withdrawal Requested',
    'Your withdrawal request of $' || NEW.amount::text || ' is pending admin approval.', 'info');
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_notify_withdrawal_created ON public.withdrawals;
CREATE TRIGGER trg_notify_withdrawal_created AFTER INSERT ON public.withdrawals
FOR EACH ROW EXECUTE FUNCTION public.notify_withdrawal_created();
