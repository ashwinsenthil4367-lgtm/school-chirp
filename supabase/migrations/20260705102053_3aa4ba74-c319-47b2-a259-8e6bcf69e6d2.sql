
CREATE POLICY "admins read exam papers" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'exam-papers' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins upload exam papers" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'exam-papers' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins update exam papers" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'exam-papers' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins delete exam papers" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'exam-papers' AND public.has_role(auth.uid(), 'admin'));
