create or replace function public.create_match(a uuid, b uuid, score real) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  m uuid;
  sa text;
  sb text;
begin
  perform 1 from public.submissions where id in (a, b) order by id for update;
  select matching_status into sa from public.submissions where id = a;
  select matching_status into sb from public.submissions where id = b;
  if sa in ('matched', 'deleted') or sb in ('matched', 'deleted') then return null; end if;
  insert into public.matches(submission_a_id, submission_b_id, confidence_score)
    values (a, b, score) returning id into m;
  update public.submissions set matching_status = 'matched', updated_at = now() where id in (a, b);
  return m;
end
$$;

revoke all on function public.create_match(uuid, uuid, real) from public, anon, authenticated;
