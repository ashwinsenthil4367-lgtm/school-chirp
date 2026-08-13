
-- Ensure pgcrypto is available for password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Create or update the authorized teacher account in auth.users
DO $$
DECLARE
  teacher_id uuid;
  teacher_email text := 'schoolnoticeboardapp@gmail.com';
  teacher_password text := 'NoticeBoard#2026';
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

  -- Remove admin role from any account other than the teacher
  DELETE FROM public.user_roles
    WHERE role = 'admin' AND user_id <> teacher_id;

  -- Ensure teacher has admin role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (teacher_id, 'admin')
  ON CONFLICT (user_id, role) DO NOTHING;
END $$;

-- Trigger to prevent admin role being granted to any other email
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
