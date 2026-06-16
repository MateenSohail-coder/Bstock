
ALTER TABLE public.user_cycles
ADD COLUMN investment_amount numeric NOT NULL DEFAULT 0,
ADD COLUMN profit_distribution jsonb NOT NULL DEFAULT '[]'::jsonb;
