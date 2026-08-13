
CREATE TABLE public.ai_rate_limits (
  bucket TEXT PRIMARY KEY,
  window_start TIMESTAMPTZ NOT NULL DEFAULT now(),
  count INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT ALL ON public.ai_rate_limits TO service_role;
ALTER TABLE public.ai_rate_limits ENABLE ROW LEVEL SECURITY;
-- No policies: only service_role (edge/server) can touch this.

CREATE OR REPLACE FUNCTION public.check_ai_rate_limit(
  _bucket TEXT,
  _window_seconds INT,
  _max_count INT
) RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _row public.ai_rate_limits%ROWTYPE;
BEGIN
  SELECT * INTO _row FROM public.ai_rate_limits WHERE bucket = _bucket FOR UPDATE;
  IF NOT FOUND THEN
    INSERT INTO public.ai_rate_limits(bucket, window_start, count, updated_at)
      VALUES (_bucket, now(), 1, now());
    RETURN TRUE;
  END IF;
  IF _row.window_start < now() - make_interval(secs => _window_seconds) THEN
    UPDATE public.ai_rate_limits
      SET window_start = now(), count = 1, updated_at = now()
      WHERE bucket = _bucket;
    RETURN TRUE;
  END IF;
  IF _row.count >= _max_count THEN
    RETURN FALSE;
  END IF;
  UPDATE public.ai_rate_limits
    SET count = count + 1, updated_at = now()
    WHERE bucket = _bucket;
  RETURN TRUE;
END;
$$;
