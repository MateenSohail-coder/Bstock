
-- 1. Remove direct INSERT policy on orders; inserts must go through confirm_cycle_order RPC
DROP POLICY IF EXISTS "Users can insert own orders" ON public.orders;

-- 2. Remove direct INSERT policy on user_cycles; inserts must go through request_tier_activation RPC
DROP POLICY IF EXISTS "Users can insert own cycles" ON public.user_cycles;

-- 3. SECURITY DEFINER function to request a tier activation with validated values only
CREATE OR REPLACE FUNCTION public.request_tier_activation(_tier_id text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _user_id uuid := auth.uid();
  _tier public.tiers%ROWTYPE;
  _balance numeric;
  _amount numeric;
  _existing uuid;
  _cycle_id uuid;
BEGIN
  IF _user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT * INTO _tier FROM public.tiers WHERE id = _tier_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid tier';
  END IF;

  SELECT id INTO _existing
  FROM public.user_cycles
  WHERE user_id = _user_id AND status IN ('pending','active')
  LIMIT 1;
  IF FOUND THEN
    RAISE EXCEPTION 'You already have a pending or active cycle';
  END IF;

  SELECT balance INTO _balance FROM public.user_balances WHERE user_id = _user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User balance not found';
  END IF;

  _amount := ROUND(_balance::numeric, 2);

  IF _amount < _tier.min_capital OR _amount > _tier.max_capital THEN
    RAISE EXCEPTION 'Balance is outside this tier''s range';
  END IF;

  INSERT INTO public.user_cycles (
    user_id, tier_id, balance_at_start, investment_amount,
    profit_distribution, mystery_box_positions,
    timer_end, status, mystery_boxes_assigned,
    mystery_boxes_triggered, orders_completed, total_orders
  ) VALUES (
    _user_id, _tier.id, _amount, _amount,
    '[]'::jsonb, '[]'::jsonb,
    now() + interval '72 hours', 'pending', 0,
    0, 0, COALESCE(_tier.total_orders, 20)
  )
  RETURNING id INTO _cycle_id;

  RETURN _cycle_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.request_tier_activation(text) TO authenticated;

-- 4. Prevent users from changing wallet is_locked flag via trigger
CREATE OR REPLACE FUNCTION public.wallets_protect_locked()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
      NEW.is_locked := true;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.is_locked IS DISTINCT FROM OLD.is_locked
       AND NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
      RAISE EXCEPTION 'Only admins can change wallet lock status';
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS wallets_protect_locked_trg ON public.wallets;
CREATE TRIGGER wallets_protect_locked_trg
BEFORE INSERT OR UPDATE ON public.wallets
FOR EACH ROW EXECUTE FUNCTION public.wallets_protect_locked();
