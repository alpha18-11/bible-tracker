drop policy if exists "admin read all roles" on public.user_roles;
alter table public.user_roles enable row level security;
