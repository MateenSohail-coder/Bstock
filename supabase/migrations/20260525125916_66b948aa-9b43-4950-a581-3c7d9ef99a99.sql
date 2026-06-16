
-- Add expiration tracking
ALTER TABLE public.user_cycles ADD COLUMN IF NOT EXISTS expired_reason text;
ALTER TABLE public.user_cycles ADD COLUMN IF NOT EXISTS expired_at timestamptz;

-- Update notify_cycle_status to also handle 'expired'
CREATE OR REPLACE FUNCTION public.notify_cycle_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
    ELSIF NEW.status = 'expired' THEN
      INSERT INTO public.notifications(user_id, title, message, type)
      VALUES (NEW.user_id, 'Plan Expired',
        'Your ' || NEW.tier_id || ' plan has expired because tasks were not completed within the 72-hour window. All associated earnings and balances have been reset to $0.',
        'error');
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_notify_cycle_status ON public.user_cycles;
CREATE TRIGGER trg_notify_cycle_status
AFTER UPDATE ON public.user_cycles
FOR EACH ROW
EXECUTE FUNCTION public.notify_cycle_status();

-- Function to expire overdue active cycles
CREATE OR REPLACE FUNCTION public.expire_overdue_cycles()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _rec record;
  _count integer := 0;
BEGIN
  FOR _rec IN
    SELECT id, user_id, tier_id, orders_completed, total_orders
    FROM public.user_cycles
    WHERE status = 'active'
      AND timer_end IS NOT NULL
      AND timer_end < now()
      AND orders_completed < total_orders
    FOR UPDATE
  LOOP
    UPDATE public.user_cycles
    SET status = 'expired',
        expired_at = now(),
        expired_reason = 'Incomplete tasks within 72-hour window ('
          || _rec.orders_completed || '/' || _rec.total_orders || ' completed)',
        updated_at = now()
    WHERE id = _rec.id;

    -- Reset all earnings/balance to 0 for this user
    UPDATE public.user_balances
    SET balance = 0, updated_at = now()
    WHERE user_id = _rec.user_id;

    _count := _count + 1;
  END LOOP;
  RETURN _count;
END;
$function$;

-- Enable extensions for scheduling
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Schedule every 5 minutes
DO $$
BEGIN
  PERFORM cron.unschedule('expire-overdue-cycles');
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

SELECT cron.schedule(
  'expire-overdue-cycles',
  '*/5 * * * *',
  $$ SELECT public.expire_overdue_cycles(); $$
);
