INSERT INTO public.tiers (id, name, brand, profit_percent, min_capital, max_capital, total_orders, sort_order) VALUES
  ('bronze',  'Bronze',   'Shein',      3,   50,    500,    20, 1),
  ('silver',  'Silver',   'Temu',       5,   501,   2000,   20, 2),
  ('gold',    'Gold',     'Walmart',    8,   2001,  5000,   20, 3),
  ('platinum','Platinum', 'Amazon',     15,  5001,  15000,  20, 4),
  ('diamond', 'Diamond',  'AliExpress', 25,  15001, 50000,  20, 5),
  ('black',   'Black',    'Alibaba',    45,  50001, 500000, 20, 6)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (user_id, display_name)
SELECT id, COALESCE(raw_user_meta_data->>'display_name', email)
FROM auth.users
WHERE NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = auth.users.id);

INSERT INTO public.user_balances (user_id, balance)
SELECT id, 0 FROM auth.users
WHERE NOT EXISTS (SELECT 1 FROM public.user_balances b WHERE b.user_id = auth.users.id);

INSERT INTO public.user_roles (user_id, role)
SELECT id, 'user'::app_role FROM auth.users u
WHERE NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = u.id);

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

DROP TRIGGER IF EXISTS on_auth_user_created_balance ON auth.users;
CREATE TRIGGER on_auth_user_created_balance
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_balance();