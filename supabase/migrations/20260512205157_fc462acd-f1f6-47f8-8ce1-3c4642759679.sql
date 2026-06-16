DO $$
DECLARE
  _admin uuid := '305a162e-8494-4eee-949e-d36fbba3b56e';
BEGIN
  DELETE FROM public.orders WHERE user_id <> _admin;
  DELETE FROM public.user_cycles WHERE user_id <> _admin;
  DELETE FROM public.deposits WHERE user_id <> _admin;
  DELETE FROM public.withdrawals WHERE user_id <> _admin;
  DELETE FROM public.balance_adjustments WHERE user_id <> _admin;
  DELETE FROM public.wallets WHERE user_id <> _admin;
  DELETE FROM public.user_balances WHERE user_id <> _admin;
  DELETE FROM public.profiles WHERE user_id <> _admin;
  DELETE FROM public.user_roles WHERE user_id <> _admin;

  DELETE FROM public.orders WHERE user_id = _admin;
  DELETE FROM public.user_cycles WHERE user_id = _admin;
  DELETE FROM public.deposits WHERE user_id = _admin;
  DELETE FROM public.withdrawals WHERE user_id = _admin;
  DELETE FROM public.balance_adjustments WHERE user_id = _admin;

  UPDATE public.user_balances SET balance = 0, updated_at = now() WHERE user_id = _admin;

  DELETE FROM auth.users WHERE id <> _admin;
END $$;