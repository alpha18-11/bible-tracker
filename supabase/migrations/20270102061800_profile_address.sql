alter table public.profiles add column if not exists address text
  constraint profiles_address_length check (char_length(address) <= 300);
