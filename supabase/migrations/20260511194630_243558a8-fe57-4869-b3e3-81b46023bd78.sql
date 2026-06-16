CREATE OR REPLACE FUNCTION public.confirm_cycle_order(_cycle_id uuid, _product_name text, _order_value numeric, _commission numeric, _is_mystery_box boolean)
 RETURNS TABLE(orders_completed integer, total_orders integer, status text, balance numeric)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _cycle public.user_cycles%ROWTYPE;
  _new_count integer;
  _new_triggered integer;
  _is_complete boolean;
  _current_balance numeric;
  _credit_amount numeric;
  _new_status text;
  _new_balance numeric;
BEGIN
  SELECT * INTO _cycle
  FROM public.user_cycles uc
  WHERE uc.id = _cycle_id
    AND uc.user_id = auth.uid()
    AND uc.status = 'active'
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
  _new_status := CASE WHEN _is_complete THEN 'completed' ELSE 'active' END;

  INSERT INTO public.orders (
    user_id, cycle_id, product_name, order_value, commission, order_number, is_mystery_box
  ) VALUES (
    auth.uid(), _cycle.id, _product_name,
    ROUND(COALESCE(_order_value, 0)::numeric, 2),
    ROUND(COALESCE(_commission, 0)::numeric, 2),
    _new_count, COALESCE(_is_mystery_box, false)
  );

  UPDATE public.user_cycles uc
  SET orders_completed = _new_count,
      mystery_boxes_triggered = _new_triggered,
      status = _new_status,
      updated_at = now()
  WHERE uc.id = _cycle.id;

  UPDATE public.user_balances ub
  SET balance = ROUND((COALESCE(_current_balance, 0) + _credit_amount)::numeric, 2),
      updated_at = now()
  WHERE ub.user_id = auth.uid()
  RETURNING ub.balance INTO _new_balance;

  orders_completed := _new_count;
  total_orders := _cycle.total_orders;
  status := _new_status;
  balance := _new_balance;
  RETURN NEXT;
END;
$function$;