CREATE OR REPLACE FUNCTION public.approve_user_cycle(
  _cycle_id uuid,
  _box_count integer,
  _positions jsonb,
  _profit_distribution jsonb,
  _timer_end timestamp with time zone
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _cycle public.user_cycles%ROWTYPE;
  _current_balance numeric;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Only admins can approve tier activations';
  END IF;

  SELECT * INTO _cycle
  FROM public.user_cycles
  WHERE id = _cycle_id
    AND status = 'pending'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pending cycle not found';
  END IF;

  SELECT balance INTO _current_balance
  FROM public.user_balances
  WHERE user_id = _cycle.user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User balance not found';
  END IF;

  IF _current_balance < _cycle.investment_amount THEN
    RAISE EXCEPTION 'Insufficient balance for approval';
  END IF;

  UPDATE public.user_balances
  SET balance = ROUND((_current_balance - _cycle.investment_amount)::numeric, 2),
      updated_at = now()
  WHERE user_id = _cycle.user_id;

  UPDATE public.user_cycles
  SET status = 'active',
      mystery_boxes_assigned = _box_count,
      mystery_box_positions = COALESCE(_positions, '[]'::jsonb),
      profit_distribution = COALESCE(_profit_distribution, '[]'::jsonb),
      timer_end = _timer_end,
      updated_at = now()
  WHERE id = _cycle.id;
END;
$$;

CREATE OR REPLACE FUNCTION public.confirm_cycle_order(
  _cycle_id uuid,
  _product_name text,
  _order_value numeric,
  _commission numeric,
  _is_mystery_box boolean
)
RETURNS TABLE(
  orders_completed integer,
  total_orders integer,
  status text,
  balance numeric
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _cycle public.user_cycles%ROWTYPE;
  _new_count integer;
  _new_triggered integer;
  _is_complete boolean;
  _current_balance numeric;
  _credit_amount numeric;
BEGIN
  SELECT * INTO _cycle
  FROM public.user_cycles
  WHERE id = _cycle_id
    AND user_id = auth.uid()
    AND status = 'active'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Active cycle not found';
  END IF;

  IF _cycle.orders_completed >= _cycle.total_orders THEN
    RAISE EXCEPTION 'Cycle already completed';
  END IF;

  SELECT ub.balance INTO _current_balance
  FROM public.user_balances ub
  WHERE ub.user_id = auth.uid()
  FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO public.user_balances (user_id, balance)
    VALUES (auth.uid(), 0)
    RETURNING user_balances.balance INTO _current_balance;
  END IF;

  _new_count := _cycle.orders_completed + 1;
  _new_triggered := _cycle.mystery_boxes_triggered + CASE WHEN _is_mystery_box THEN 1 ELSE 0 END;
  _is_complete := _new_count >= _cycle.total_orders;
  _credit_amount := ROUND(COALESCE(_commission, 0)::numeric, 2) + CASE WHEN _is_complete THEN COALESCE(_cycle.investment_amount, 0) ELSE 0 END;

  INSERT INTO public.orders (
    user_id,
    cycle_id,
    product_name,
    order_value,
    commission,
    order_number,
    is_mystery_box
  ) VALUES (
    auth.uid(),
    _cycle.id,
    _product_name,
    ROUND(COALESCE(_order_value, 0)::numeric, 2),
    ROUND(COALESCE(_commission, 0)::numeric, 2),
    _new_count,
    COALESCE(_is_mystery_box, false)
  );

  UPDATE public.user_cycles
  SET orders_completed = _new_count,
      mystery_boxes_triggered = _new_triggered,
      status = CASE WHEN _is_complete THEN 'completed' ELSE 'active' END,
      updated_at = now()
  WHERE id = _cycle.id;

  UPDATE public.user_balances
  SET balance = ROUND((COALESCE(_current_balance, 0) + _credit_amount)::numeric, 2),
      updated_at = now()
  WHERE user_id = auth.uid()
  RETURNING user_balances.balance INTO balance;

  orders_completed := _new_count;
  total_orders := _cycle.total_orders;
  status := CASE WHEN _is_complete THEN 'completed' ELSE 'active' END;
  RETURN NEXT;
END;
$$;

GRANT EXECUTE ON FUNCTION public.approve_user_cycle(uuid, integer, jsonb, jsonb, timestamp with time zone) TO authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_cycle_order(uuid, text, numeric, numeric, boolean) TO authenticated;