alter table public.submissions
  add column if not exists email text,
  add column if not exists match_email_sent_at timestamptz,
  add column if not exists match_email_claimed_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'submissions_email_length'
      and conrelid = 'public.submissions'::regclass
  ) then
    alter table public.submissions
      add constraint submissions_email_length check (email is null or char_length(email) <= 254);
  end if;
end
$$;
