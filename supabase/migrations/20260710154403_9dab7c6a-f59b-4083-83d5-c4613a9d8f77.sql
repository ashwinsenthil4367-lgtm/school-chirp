
-- Notices: main public feed sorts by is_important desc, notice_date desc and filters by expires_at
CREATE INDEX IF NOT EXISTS idx_notices_important_date ON public.notices (is_important DESC, notice_date DESC);
CREATE INDEX IF NOT EXISTS idx_notices_expires_at ON public.notices (expires_at) WHERE expires_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_notices_notice_date ON public.notices (notice_date DESC);
CREATE INDEX IF NOT EXISTS idx_notices_category ON public.notices (category);
CREATE INDEX IF NOT EXISTS idx_notices_audience ON public.notices (audience);

-- Events: calendar and upcoming lists sort by event_date
CREATE INDEX IF NOT EXISTS idx_events_event_date ON public.events (event_date);

-- user_roles: has_role() runs on every authenticated request
CREATE INDEX IF NOT EXISTS idx_user_roles_user_role ON public.user_roles (user_id, role);

-- Exam analyses: admin history list sorts by created_at
CREATE INDEX IF NOT EXISTS idx_exam_analyses_created_at ON public.exam_analyses (created_at DESC);

ANALYZE public.notices;
ANALYZE public.events;
ANALYZE public.user_roles;
ANALYZE public.exam_analyses;
