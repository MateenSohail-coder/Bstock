
-- Helper: notify all admins
CREATE OR REPLACE FUNCTION public.notify_admins(_title text, _message text, _type text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.notifications (user_id, title, message, type)
  SELECT ur.user_id, _title, _message, _type
  FROM public.user_roles ur
  WHERE ur.role = 'admin';
END;
$$;

-- Admin notification: new deposit
CREATE OR REPLACE FUNCTION public.notify_admins_deposit_created()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _code text;
BEGIN
  SELECT user_code INTO _code FROM public.profiles WHERE user_id = NEW.user_id;
  PERFORM public.notify_admins(
    'New Deposit Request',
    'User ' || COALESCE(_code, NEW.user_id::text) || ' submitted a deposit of $' || NEW.amount::text || '.',
    'info'
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_admins_deposit_created ON public.deposits;
CREATE TRIGGER trg_notify_admins_deposit_created
AFTER INSERT ON public.deposits
FOR EACH ROW EXECUTE FUNCTION public.notify_admins_deposit_created();

-- Admin notification: new withdrawal
CREATE OR REPLACE FUNCTION public.notify_admins_withdrawal_created()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _code text;
BEGIN
  SELECT user_code INTO _code FROM public.profiles WHERE user_id = NEW.user_id;
  PERFORM public.notify_admins(
    'New Withdrawal Request',
    'User ' || COALESCE(_code, NEW.user_id::text) || ' requested a withdrawal of $' || NEW.amount::text || ' to ' || NEW.wallet_address || '.',
    'info'
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_admins_withdrawal_created ON public.withdrawals;
CREATE TRIGGER trg_notify_admins_withdrawal_created
AFTER INSERT ON public.withdrawals
FOR EACH ROW EXECUTE FUNCTION public.notify_admins_withdrawal_created();

-- Admin notification: new tier activation (pending cycle)
CREATE OR REPLACE FUNCTION public.notify_admins_cycle_created()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _code text;
BEGIN
  IF NEW.status = 'pending' THEN
    SELECT user_code INTO _code FROM public.profiles WHERE user_id = NEW.user_id;
    PERFORM public.notify_admins(
      'New Tier Activation',
      'User ' || COALESCE(_code, NEW.user_id::text) || ' requested tier ' || NEW.tier_id || ' ($' || NEW.investment_amount::text || ').',
      'info'
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_admins_cycle_created ON public.user_cycles;
CREATE TRIGGER trg_notify_admins_cycle_created
AFTER INSERT ON public.user_cycles
FOR EACH ROW EXECUTE FUNCTION public.notify_admins_cycle_created();

-- Make sure deposit/withdrawal user-side "submitted" triggers exist
DROP TRIGGER IF EXISTS trg_notify_deposit_created ON public.deposits;
CREATE TRIGGER trg_notify_deposit_created
AFTER INSERT ON public.deposits
FOR EACH ROW EXECUTE FUNCTION public.notify_deposit_created();

DROP TRIGGER IF EXISTS trg_notify_withdrawal_created ON public.withdrawals;
CREATE TRIGGER trg_notify_withdrawal_created
AFTER INSERT ON public.withdrawals
FOR EACH ROW EXECUTE FUNCTION public.notify_withdrawal_created();

DROP TRIGGER IF EXISTS trg_notify_deposit_status ON public.deposits;
CREATE TRIGGER trg_notify_deposit_status
AFTER UPDATE ON public.deposits
FOR EACH ROW EXECUTE FUNCTION public.notify_deposit_status();

DROP TRIGGER IF EXISTS trg_notify_withdrawal_status ON public.withdrawals;
CREATE TRIGGER trg_notify_withdrawal_status
AFTER UPDATE ON public.withdrawals
FOR EACH ROW EXECUTE FUNCTION public.notify_withdrawal_status();

-- User notification: tier cycle status change (approved/rejected)
CREATE OR REPLACE FUNCTION public.notify_cycle_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status <> OLD.status THEN
    IF NEW.status = 'active' THEN
      INSERT INTO public.notifications(user_id, title, message, type)
      VALUES (NEW.user_id, 'Tier Activated',
        'Your tier ' || NEW.tier_id || ' has been approved. Investment of $' || NEW.investment_amount::text || ' is now active.',
        'success');
    ELSIF NEW.status = 'rejected' THEN
      INSERT INTO public.notifications(user_id, title, message, type)
      VALUES (NEW.user_id, 'Tier Rejected',
        'Your tier activation request for ' || NEW.tier_id || ' was rejected.',
        'error');
    ELSIF NEW.status = 'completed' THEN
      INSERT INTO public.notifications(user_id, title, message, type)
      VALUES (NEW.user_id, 'Cycle Completed',
        'Your ' || NEW.tier_id || ' cycle is complete and your capital has been returned.',
        'success');
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_cycle_status ON public.user_cycles;
CREATE TRIGGER trg_notify_cycle_status
AFTER UPDATE ON public.user_cycles
FOR EACH ROW EXECUTE FUNCTION public.notify_cycle_status();
