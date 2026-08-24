
CREATE EXTENSION IF NOT EXISTS pgcrypto;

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

CREATE INDEX IF NOT EXISTS idx_notices_important_date ON public.notices (is_important DESC, notice_date DESC);
CREATE INDEX IF NOT EXISTS idx_notices_expires_at ON public.notices (expires_at) WHERE expires_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_notices_notice_date ON public.notices (notice_date DESC);
CREATE INDEX IF NOT EXISTS idx_notices_category ON public.notices (category);
CREATE INDEX IF NOT EXISTS idx_events_event_date ON public.events (event_date);
CREATE INDEX IF NOT EXISTS idx_user_roles_user_role ON public.user_roles (user_id, role);
CREATE INDEX IF NOT EXISTS idx_exam_analyses_created_at ON public.exam_analyses (created_at DESC);

CREATE TABLE public.sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grade smallint NOT NULL,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (grade, name)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sections TO authenticated;
GRANT ALL ON public.sections TO service_role;
ALTER TABLE public.sections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins manage sections" ON public.sections FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.teachers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  email text UNIQUE NOT NULL,
  phone text,
  subject text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.teachers TO authenticated;
GRANT ALL ON public.teachers TO service_role;
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins manage teachers" ON public.teachers FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE INDEX idx_teachers_subject ON public.teachers (subject);

CREATE TABLE public.students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admission_no text UNIQUE NOT NULL,
  full_name text NOT NULL,
  grade smallint NOT NULL,
  section_id uuid REFERENCES public.sections(id) ON DELETE SET NULL,
  roll_no smallint NOT NULL,
  parent_name text,
  parent_phone text,
  dob date,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.students TO authenticated;
GRANT ALL ON public.students TO service_role;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins manage students" ON public.students FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE INDEX idx_students_grade_section ON public.students (grade, section_id, roll_no);
CREATE INDEX idx_students_section ON public.students (section_id);
CREATE INDEX idx_students_name ON public.students (full_name);

CREATE TABLE public.attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  attendance_date date NOT NULL,
  status text NOT NULL CHECK (status IN ('present','absent','leave')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, attendance_date)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.attendance TO authenticated;
GRANT ALL ON public.attendance TO service_role;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins manage attendance" ON public.attendance FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE INDEX idx_attendance_student_date ON public.attendance (student_id, attendance_date DESC);
CREATE INDEX idx_attendance_date ON public.attendance (attendance_date DESC);

CREATE TABLE public.exam_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  exam_name text NOT NULL,
  subject text NOT NULL,
  marks_obtained numeric(5,2) NOT NULL,
  max_marks numeric(5,2) NOT NULL DEFAULT 100,
  exam_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.exam_records TO authenticated;
GRANT ALL ON public.exam_records TO service_role;
ALTER TABLE public.exam_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins manage exam records" ON public.exam_records FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE INDEX idx_exam_records_student ON public.exam_records (student_id);
CREATE INDEX idx_exam_records_exam ON public.exam_records (exam_name, subject);

CREATE TABLE public.ai_rate_limits (
  bucket TEXT PRIMARY KEY,
  window_start TIMESTAMPTZ NOT NULL DEFAULT now(),
  count INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT ALL ON public.ai_rate_limits TO service_role;
ALTER TABLE public.ai_rate_limits ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.get_student_attendance(
  _admission_no text,
  _dob date,
  _from date DEFAULT (now() - interval '180 days')::date,
  _to date DEFAULT now()::date
)
RETURNS TABLE (
  student_id uuid, full_name text, grade int, section_name text,
  attendance_date date, status text,
  total_days int, present_days int, absent_days int, leave_days int,
  attendance_percentage numeric
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE _sid uuid; _name text; _grade int; _section text;
        _total int; _present int; _absent int; _leave int;
BEGIN
  SELECT s.id, s.full_name, s.grade, sec.name
    INTO _sid, _name, _grade, _section
  FROM public.students s
  LEFT JOIN public.sections sec ON sec.id = s.section_id
  WHERE lower(s.admission_no) = lower(_admission_no) AND s.dob = _dob
  LIMIT 1;
  IF _sid IS NULL THEN RETURN; END IF;

  SELECT count(*)::int,
         count(*) FILTER (WHERE a.status='present')::int,
         count(*) FILTER (WHERE a.status='absent')::int,
         count(*) FILTER (WHERE a.status='leave')::int
    INTO _total, _present, _absent, _leave
  FROM public.attendance a
  WHERE a.student_id = _sid AND a.attendance_date BETWEEN _from AND _to;

  RETURN QUERY
  SELECT _sid, _name, _grade, _section,
         a.attendance_date, a.status,
         _total, _present, _absent, _leave,
         CASE WHEN _total = 0 THEN 0
              ELSE round((_present::numeric / _total) * 100, 2) END
  FROM public.attendance a
  WHERE a.student_id = _sid AND a.attendance_date BETWEEN _from AND _to
  ORDER BY a.attendance_date DESC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_student_attendance(text, date, date, date) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_class_attendance_summary(
  _grade int, _section_id uuid, _from date, _to date
)
RETURNS TABLE (
  student_id uuid, admission_no text, roll_no int, full_name text,
  total_days int, present_days int, absent_days int, leave_days int,
  attendance_percentage numeric
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT s.id, s.admission_no, s.roll_no, s.full_name,
    count(a.id)::int,
    count(a.id) FILTER (WHERE a.status='present')::int,
    count(a.id) FILTER (WHERE a.status='absent')::int,
    count(a.id) FILTER (WHERE a.status='leave')::int,
    CASE WHEN count(a.id)=0 THEN 0
         ELSE round((count(a.id) FILTER (WHERE a.status='present')::numeric / count(a.id))*100, 2) END
  FROM public.students s
  LEFT JOIN public.attendance a
    ON a.student_id = s.id AND a.attendance_date BETWEEN _from AND _to
  WHERE s.grade = _grade
    AND (_section_id IS NULL OR s.section_id = _section_id)
    AND public.has_role(auth.uid(), 'admin')
  GROUP BY s.id, s.admission_no, s.roll_no, s.full_name
  ORDER BY s.roll_no;
$$;

GRANT EXECUTE ON FUNCTION public.get_class_attendance_summary(int, uuid, date, date) TO authenticated;

CREATE TABLE public.support_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_name text NOT NULL CHECK (char_length(student_name) BETWEEN 1 AND 100),
  grade text NOT NULL CHECK (char_length(grade) BETWEEN 1 AND 20),
  section text NOT NULL CHECK (char_length(section) BETWEEN 1 AND 20),
  description text NOT NULL CHECK (char_length(description) BETWEEN 1 AND 1000),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved')),
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT INSERT ON public.support_requests TO anon, authenticated;
GRANT ALL ON public.support_requests TO service_role;

ALTER TABLE public.support_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit support requests"
  ON public.support_requests FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE INDEX idx_support_requests_created_at ON public.support_requests (created_at DESC);
CREATE INDEX idx_support_requests_status ON public.support_requests (status);

CREATE TABLE public.principal_credentials (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  password_hash text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.principal_credentials TO service_role;
ALTER TABLE public.principal_credentials ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.verify_principal_password(_pw text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public, extensions
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.principal_credentials
    WHERE id = 1 AND password_hash = crypt(_pw, password_hash)
  );
$$;

CREATE OR REPLACE FUNCTION public.set_principal_password(_pw text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  INSERT INTO public.principal_credentials (id, password_hash, updated_at)
  VALUES (1, crypt(_pw, gen_salt('bf', 10)), now())
  ON CONFLICT (id) DO UPDATE
    SET password_hash = EXCLUDED.password_hash, updated_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.verify_principal_password(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_principal_password(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.verify_principal_password(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.set_principal_password(text) TO service_role;

SELECT public.set_principal_password('#123');

INSERT INTO public.support_requests (student_name, grade, section, description, status, created_at) VALUES
  ('Aarav Sharma', '9', 'A', 'I am struggling to keep up with algebra topics in Mathematics and would appreciate extra help sessions after school.', 'open', now() - interval '2 days'),
  ('Meera Iyer', '11', 'B', 'A group of students has been repeatedly teasing me about my accent during lunch break. It is affecting my confidence in class.', 'open', now() - interval '4 days'),
  ('Rohan Patel', '7', 'C', 'The projector in our classroom has not been working for two weeks, which makes it hard to follow visual lessons.', 'open', now() - interval '1 day'),
  ('Sara Khan', '10', 'A', 'I have been feeling very anxious before exams and often cannot sleep the night before. I would like to speak to a counsellor.', 'resolved', now() - interval '10 days'),
  ('Kabir Verma', '12', 'D', 'The Physics practical instructions are moving too fast and several of us are unable to complete the experiments in time.', 'open', now() - interval '6 days');

-- Authorized admin (teacher) account
DO $$
DECLARE
  teacher_id uuid;
  teacher_email text := 'schoolnoticeboardapp@gmail.com';
  teacher_password text := 'noticeboard#2026';
BEGIN
  SELECT id INTO teacher_id FROM auth.users WHERE email = teacher_email;

  IF teacher_id IS NULL THEN
    teacher_id := gen_random_uuid();
    INSERT INTO auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, recovery_sent_at, last_sign_in_at,
      raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      teacher_id, 'authenticated', 'authenticated', teacher_email,
      crypt(teacher_password, gen_salt('bf')),
      now(), NULL, NULL,
      '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
      now(), now(), '', '', '', ''
    );
    INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    VALUES (
      gen_random_uuid(), teacher_id,
      jsonb_build_object('sub', teacher_id::text, 'email', teacher_email, 'email_verified', true),
      'email', teacher_id::text, now(), now(), now()
    );
  ELSE
    UPDATE auth.users
      SET encrypted_password = crypt(teacher_password, gen_salt('bf')),
          email_confirmed_at = COALESCE(email_confirmed_at, now()),
          updated_at = now()
      WHERE id = teacher_id;
  END IF;

  DELETE FROM public.user_roles
    WHERE role = 'admin' AND user_id <> teacher_id;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (teacher_id, 'admin')
  ON CONFLICT (user_id, role) DO NOTHING;
END $$;

CREATE OR REPLACE FUNCTION public.enforce_single_admin()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_email text;
BEGIN
  IF NEW.role = 'admin' THEN
    SELECT email INTO user_email FROM auth.users WHERE id = NEW.user_id;
    IF user_email IS DISTINCT FROM 'schoolnoticeboardapp@gmail.com' THEN
      RAISE EXCEPTION 'Only the authorized teacher account can hold admin role';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_single_admin_trg ON public.user_roles;
CREATE TRIGGER enforce_single_admin_trg
  BEFORE INSERT OR UPDATE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.enforce_single_admin();

REVOKE EXECUTE ON FUNCTION public.enforce_single_admin() FROM PUBLIC, anon, authenticated;
