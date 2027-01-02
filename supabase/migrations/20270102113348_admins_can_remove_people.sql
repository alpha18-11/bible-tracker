create or replace function public.admin_remove_admin(target_user_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- One change at a time, so two admins can't remove each other at once
  lock table public.user_roles in share row exclusive mode;
  if not exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'admin') then
    raise exception 'Only admins can remove admins' using errcode = '42501';
  end if;
  if target_user_id = auth.uid() then
    raise exception 'You can''t remove yourself as an admin' using errcode = '22023';
  end if;
  delete from public.user_roles ur where ur.user_id = target_user_id and ur.role = 'admin';
end $$;

create or replace function public.admin_remove_reader(target_user_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  lock table public.user_roles in share row exclusive mode;
  if not exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'admin') then
    raise exception 'Only admins can remove readers' using errcode = '42501';
  end if;
  if exists (select 1 from public.user_roles ur where ur.user_id = target_user_id and ur.role = 'admin') then
    raise exception 'Remove this person as an admin first' using errcode = '22023';
  end if;
  -- The profile and reading ticks go with the login
  delete from auth.users u where u.id = target_user_id;
  if not found then
    raise exception 'That account no longer exists' using errcode = '22023';
  end if;
end $$;

revoke all on function public.admin_remove_admin(uuid) from public, anon;
revoke all on function public.admin_remove_reader(uuid) from public, anon;
grant execute on function public.admin_remove_admin(uuid) to authenticated;
grant execute on function public.admin_remove_reader(uuid) to authenticated;

-- A short phone number must not stop the account being created; the app asks for it again
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  given_phone text := left(trim(new.raw_user_meta_data->>'phone'), 20);
begin
  insert into public.profiles (user_id, full_name, email, phone, address, approval_status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.email,
    case when length(given_phone) >= 10 then given_phone end,
    nullif(left(trim(new.raw_user_meta_data->>'address'), 300), ''),
    'pending'
  );
  return new;
end $$;
