
CREATE TABLE public.exam_analyses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  subject TEXT NOT NULL,
  class_name TEXT NOT NULL,
  teacher_name TEXT NOT NULL,
  pdf_url TEXT NOT NULL,
  pdf_name TEXT NOT NULL,
  extracted_text TEXT,
  analysis JSONB,
  status TEXT NOT NULL DEFAULT 'completed',
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.exam_analyses TO authenticated;
GRANT ALL ON public.exam_analyses TO service_role;

ALTER TABLE public.exam_analyses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admins view exam analyses" ON public.exam_analyses
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins insert exam analyses" ON public.exam_analyses
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins update exam analyses" ON public.exam_analyses
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins delete exam analyses" ON public.exam_analyses
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER exam_analyses_updated_at
  BEFORE UPDATE ON public.exam_analyses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX exam_analyses_created_at_idx ON public.exam_analyses (created_at DESC);
