
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- support_requests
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

-- Anyone can submit; nobody (client-side) can read/update/delete. Principal ops go through service_role.
CREATE POLICY "Anyone can submit support requests"
  ON public.support_requests FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE INDEX idx_support_requests_created_at ON public.support_requests (created_at DESC);
CREATE INDEX idx_support_requests_status ON public.support_requests (status);

-- principal_credentials (single row)
CREATE TABLE public.principal_credentials (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  password_hash text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.principal_credentials TO service_role;
ALTER TABLE public.principal_credentials ENABLE ROW LEVEL SECURITY;
-- No policies: only service_role (bypasses RLS) can access.

-- Password helpers (SECURITY DEFINER; only service_role can EXECUTE)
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

-- Seed initial password: Principal@123
SELECT public.set_principal_password('Principal@123');

-- Seed 5 sample support requests
INSERT INTO public.support_requests (student_name, grade, section, description, status, created_at) VALUES
  ('Aarav Sharma', '9', 'A', 'I am struggling to keep up with algebra topics in Mathematics and would appreciate extra help sessions after school.', 'open', now() - interval '2 days'),
  ('Meera Iyer', '11', 'B', 'A group of students has been repeatedly teasing me about my accent during lunch break. It is affecting my confidence in class.', 'open', now() - interval '4 days'),
  ('Rohan Patel', '7', 'C', 'The projector in our classroom has not been working for two weeks, which makes it hard to follow visual lessons.', 'open', now() - interval '1 day'),
  ('Sara Khan', '10', 'A', 'I have been feeling very anxious before exams and often cannot sleep the night before. I would like to speak to a counsellor.', 'resolved', now() - interval '10 days'),
  ('Kabir Verma', '12', 'D', 'The Physics practical instructions are moving too fast and several of us are unable to complete the experiments in time.', 'open', now() - interval '6 days');

-- Daily cleanup: delete requests older than 30 days
SELECT cron.schedule(
  'delete-old-support-requests',
  '15 3 * * *',
  $$DELETE FROM public.support_requests WHERE created_at < now() - interval '30 days';$$
);
