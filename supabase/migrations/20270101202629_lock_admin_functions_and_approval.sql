create or replace function public.admin_progress_summary()
returns table(user_id uuid, full_name text, email text, completed integer, percent numeric)
language sql security definer set search_path = '' as $$
  select p.user_id, p.full_name, p.email,
    count(distinct rp.day)::integer as completed,
    round((count(distinct rp.day)::numeric / 365) * 100, 2) as percent
  from public.profiles p
  left join public.reading_progress rp on rp.user_id = p.user_id
  where p.approval_status = 'approved'
    and exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'admin')
  group by p.user_id, p.full_name, p.email
  order by completed desc;
$$;
revoke all on function public.admin_progress_summary() from public, anon;
grant execute on function public.admin_progress_summary() to authenticated;
revoke all on function public.admin_user_progress() from public, anon, authenticated;

create or replace function public.protect_profile_approval()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon','authenticated') and not exists (
    select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'admin') then
    if tg_op = 'INSERT' then
      new.approval_status := 'pending';
      new.is_admin := false;
    elsif new.approval_status is distinct from old.approval_status
       or new.is_admin is distinct from old.is_admin
       or new.user_id is distinct from old.user_id then
      raise exception 'Only admins can change approval status' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger protect_profile_approval before insert or update on public.profiles
for each row execute function public.protect_profile_approval();
