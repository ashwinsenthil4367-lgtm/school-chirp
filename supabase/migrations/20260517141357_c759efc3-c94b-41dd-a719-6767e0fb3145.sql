
-- Trigger: first ever signup becomes admin
create or replace function public.handle_new_user_admin_bootstrap()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_bootstrap_admin on auth.users;
create trigger on_auth_user_created_bootstrap_admin
after insert on auth.users
for each row execute function public.handle_new_user_admin_bootstrap();

-- Backfill: if no admin yet, promote the oldest existing user
do $$
declare first_uid uuid;
begin
  if not exists (select 1 from public.user_roles where role = 'admin') then
    select id into first_uid from auth.users order by created_at asc limit 1;
    if first_uid is not null then
      insert into public.user_roles (user_id, role) values (first_uid, 'admin')
      on conflict do nothing;
    end if;
  end if;
end $$;
