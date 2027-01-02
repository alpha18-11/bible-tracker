alter table public.reading_progress add constraint reading_progress_day_in_plan check (day between 1 and 365);
