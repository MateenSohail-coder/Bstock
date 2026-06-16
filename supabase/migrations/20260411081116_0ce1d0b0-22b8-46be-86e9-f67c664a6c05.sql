-- Add mystery_box_positions to track exactly which orders are mystery boxes
ALTER TABLE public.user_cycles ADD COLUMN mystery_box_positions jsonb NOT NULL DEFAULT '[]'::jsonb;