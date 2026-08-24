
-- Normalize 'late' -> 'present' (treat as attended) so we can constrain to present/absent/leave.
UPDATE public.attendance SET status = 'present' WHERE status = 'late';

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

ALTER TABLE public.attendance DROP CONSTRAINT IF EXISTS attendance_status_check;
ALTER TABLE public.attendance ADD CONSTRAINT attendance_status_check
  CHECK (status IN ('present','absent','leave'));

CREATE INDEX IF NOT EXISTS idx_students_grade_section ON public.students(grade, section_id, roll_no);
