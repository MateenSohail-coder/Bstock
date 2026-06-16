
-- RLS policies for deposit-screenshots bucket
CREATE POLICY "Users can upload own deposit screenshots"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'deposit-screenshots'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can view own deposit screenshots"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'deposit-screenshots'
  AND (
    auth.uid()::text = (storage.foldername(name))[1]
    OR public.has_role(auth.uid(), 'admin'::app_role)
  )
);

CREATE POLICY "Admins can manage all deposit screenshots"
ON storage.objects FOR ALL TO authenticated
USING (
  bucket_id = 'deposit-screenshots'
  AND public.has_role(auth.uid(), 'admin'::app_role)
)
WITH CHECK (
  bucket_id = 'deposit-screenshots'
  AND public.has_role(auth.uid(), 'admin'::app_role)
);
