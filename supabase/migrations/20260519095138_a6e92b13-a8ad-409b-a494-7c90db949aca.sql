
-- Deduct balance on withdrawal insert
CREATE OR REPLACE FUNCTION public.withdrawal_lock_funds()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE _bal numeric;
BEGIN
  SELECT balance INTO _bal FROM public.user_balances WHERE user_id = NEW.user_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User balance not found';
  END IF;
  IF _bal < NEW.amount THEN
    RAISE EXCEPTION 'Insufficient balance for withdrawal';
  END IF;
  UPDATE public.user_balances
    SET balance = ROUND((_bal - NEW.amount)::numeric, 2), updated_at = now()
    WHERE user_id = NEW.user_id;
  NEW.status := COALESCE(NEW.status, 'pending');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_withdrawal_lock_funds ON public.withdrawals;
CREATE TRIGGER trg_withdrawal_lock_funds
  BEFORE INSERT ON public.withdrawals
  FOR EACH ROW EXECUTE FUNCTION public.withdrawal_lock_funds();

-- Refund on rejection
CREATE OR REPLACE FUNCTION public.withdrawal_refund_on_reject()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE _bal numeric;
BEGIN
  IF NEW.status <> OLD.status THEN
    IF NEW.status = 'rejected' AND OLD.status = 'pending' THEN
      SELECT balance INTO _bal FROM public.user_balances WHERE user_id = NEW.user_id FOR UPDATE;
      IF FOUND THEN
        UPDATE public.user_balances
          SET balance = ROUND((_bal + NEW.amount)::numeric, 2), updated_at = now()
          WHERE user_id = NEW.user_id;
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_withdrawal_refund_on_reject ON public.withdrawals;
CREATE TRIGGER trg_withdrawal_refund_on_reject
  AFTER UPDATE ON public.withdrawals
  FOR EACH ROW EXECUTE FUNCTION public.withdrawal_refund_on_reject();

-- Reattach existing notification triggers if missing
DROP TRIGGER IF EXISTS trg_notify_withdrawal_created ON public.withdrawals;
CREATE TRIGGER trg_notify_withdrawal_created
  AFTER INSERT ON public.withdrawals
  FOR EACH ROW EXECUTE FUNCTION public.notify_withdrawal_created();

DROP TRIGGER IF EXISTS trg_notify_admins_withdrawal_created ON public.withdrawals;
CREATE TRIGGER trg_notify_admins_withdrawal_created
  AFTER INSERT ON public.withdrawals
  FOR EACH ROW EXECUTE FUNCTION public.notify_admins_withdrawal_created();

DROP TRIGGER IF EXISTS trg_notify_withdrawal_status ON public.withdrawals;
CREATE TRIGGER trg_notify_withdrawal_status
  AFTER UPDATE ON public.withdrawals
  FOR EACH ROW EXECUTE FUNCTION public.notify_withdrawal_status();
