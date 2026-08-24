CREATE TYPE public.notice_audience AS ENUM ('all', 'grade_11', 'grade_12');

ALTER TABLE public.notices
  ADD COLUMN audience public.notice_audience NOT NULL DEFAULT 'all';

CREATE INDEX IF NOT EXISTS idx_notices_audience ON public.notices(audience);