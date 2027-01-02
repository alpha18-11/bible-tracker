create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id, full_name, email, phone, address, approval_status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.email,
    nullif(left(trim(new.raw_user_meta_data->>'phone'), 20), ''),
    nullif(left(trim(new.raw_user_meta_data->>'address'), 300), ''),
    'pending'
  );
  return new;
end $$;
