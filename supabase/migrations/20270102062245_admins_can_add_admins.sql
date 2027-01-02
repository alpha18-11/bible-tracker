create or replace function public.admin_list_admins()
returns table(user_id uuid)
language sql stable security definer set search_path = '' as $$
  select ur.user_id from public.user_roles ur
  where ur.role = 'admin'
    and exists (select 1 from public.user_roles me where me.user_id = auth.uid() and me.role = 'admin');
$$;

create or replace function public.admin_make_admin(target_user_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'admin') then
    raise exception 'Only admins can add admins' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles p where p.user_id = target_user_id and p.approval_status = 'approved') then
    raise exception 'Only approved readers can become admins' using errcode = '22023';
  end if;
  insert into public.user_roles (user_id, role) values (target_user_id, 'admin')
  on conflict (user_id) do update set role = 'admin';
end $$;

revoke all on function public.admin_list_admins() from public, anon;
revoke all on function public.admin_make_admin(uuid) from public, anon;
grant execute on function public.admin_list_admins() to authenticated;
grant execute on function public.admin_make_admin(uuid) to authenticated;
