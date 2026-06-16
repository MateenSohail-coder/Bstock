-- Track admin balance adjustments so they appear in users' transaction history
CREATE TABLE public.balance_adjustments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  admin_id UUID NOT NULL,
  amount NUMERIC NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('credit', 'debit')),
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.balance_adjustments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own adjustments"
ON public.balance_adjustments FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage adjustments"
ON public.balance_adjustments FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Allow users to UPDATE their own wallet (currently insert-only). Edits gated in app to once per 72h.
CREATE POLICY "Users can update own wallet"
ON public.wallets FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);