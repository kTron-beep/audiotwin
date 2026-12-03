alter table public.matches
  add column if not exists share_a_opt_in boolean not null default false,
  add column if not exists share_b_opt_in boolean not null default false;

create or replace function public.public_country_signals()
returns table(country text, search_count bigint)
language sql stable security definer set search_path = public, pg_temp as $$
  select s.country, count(*)::bigint
  from public.submissions s
  where s.matching_status <> 'deleted'
  group by s.country
  having count(*) >= 5
  order by count(*) desc, s.country asc
$$;

revoke all on function public.public_country_signals() from public, anon, authenticated;
grant execute on function public.public_country_signals() to service_role;
