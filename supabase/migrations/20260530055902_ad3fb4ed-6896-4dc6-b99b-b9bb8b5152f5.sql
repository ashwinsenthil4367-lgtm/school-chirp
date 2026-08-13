-- Remove the legacy auto-admin bootstrap function. It is no longer
-- referenced by any trigger, and we are also removing the client-side
-- signup path that used to promote the first signup to admin.
DROP FUNCTION IF EXISTS public.handle_new_user_admin_bootstrap() CASCADE;