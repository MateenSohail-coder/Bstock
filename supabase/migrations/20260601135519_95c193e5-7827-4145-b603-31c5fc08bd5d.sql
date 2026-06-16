
-- 1) Prevent privilege escalation on user_roles
-- Existing policies: Admins can manage all roles (ALL), Users can view own roles (SELECT).
-- Add a RESTRICTIVE policy so only admins can INSERT/UPDATE/DELETE. SECURITY DEFINER
-- triggers (handle_new_user, ensure_user_account) bypass RLS so signup still works.
DROP POLICY IF EXISTS "Only admins can mutate roles" ON public.user_roles;
CREATE POLICY "Only admins can mutate roles"
ON public.user_roles
AS RESTRICTIVE
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- Allow SELECT for the user's own row (RESTRICTIVE above would block it otherwise)
DROP POLICY IF EXISTS "Only admins can mutate roles" ON public.user_roles;
CREATE POLICY "Block non-admin role writes"
ON public.user_roles
AS RESTRICTIVE
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Block non-admin role updates"
ON public.user_roles
AS RESTRICTIVE
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Block non-admin role deletes"
ON public.user_roles
AS RESTRICTIVE
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- 2) Remove user-side UPDATE on user_cycles. All legitimate updates flow through
-- SECURITY DEFINER functions (confirm_cycle_order, approve_user_cycle,
-- expire_overdue_cycles) which bypass RLS. This prevents users from tampering
-- with investment_amount, profit_distribution, orders_completed, etc.
DROP POLICY IF EXISTS "Users can update own cycles" ON public.user_cycles;
