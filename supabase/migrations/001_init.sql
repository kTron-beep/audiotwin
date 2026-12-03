create extension if not exists pgcrypto;
create table submissions (
  id uuid primary key default gen_random_uuid(),
  birth_year int not null check (birth_year between 1940 and 2014),
  country text not null,
  email text constraint submissions_email_length check (email is null or char_length(email) <= 254),
  match_email_sent_at timestamptz,
  match_email_claimed_at timestamptz,
  own_zodiac text,            -- optional, self-reported (enables zodiac verification)
  own_listening_time text,    -- optional, self-reported
  own_spotify_joined text,    -- optional, self-reported month and year
  instagram_username text not null check (instagram_username ~ '^[A-Za-z0-9._]{1,30}$'),
  tiktok_username text, snapchat_username text, x_username text, other_socials jsonb,
  uploaded_image_path text,
  extracted_card_country text, extracted_card_age int, extracted_card_zodiac text,
  extracted_card_listening_time text, extracted_card_joined_spotify text,
  extraction_confidence real not null default 0,
  matching_status text not null default 'pending'
    check (matching_status in ('pending','needs_review','needs_verification','matched','deleted')),
  private_access_token_hash text not null unique,   -- sha256; raw token never stored
  consent_timestamp timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on submissions (matching_status, extracted_card_country, extracted_card_age);
create index on submissions (country, birth_year);
create table matches (
  id uuid primary key default gen_random_uuid(),
  submission_a_id uuid not null references submissions(id) on delete cascade,
  submission_b_id uuid not null references submissions(id) on delete cascade,
  confidence_score real not null,
  matched_at timestamptz not null default now(),
  status text not null default 'confirmed' check (status in ('confirmed','revoked')),
  share_a_opt_in boolean not null default false,
  share_b_opt_in boolean not null default false,
  check (submission_a_id <> submission_b_id)
);
create unique index matches_a_once on matches (submission_a_id) where status='confirmed';
create unique index matches_b_once on matches (submission_b_id) where status='confirmed';
alter table submissions enable row level security;  -- no policies: service role only
alter table matches enable row level security;
-- Storage: create PRIVATE bucket "cards", no policies; serve via short-lived signed URLs.
create or replace function create_match(a uuid, b uuid, score real) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare m uuid; sa text; sb text;
begin
  perform 1 from public.submissions where id in (a,b) order by id for update;
  select matching_status into sa from public.submissions where id=a;
  select matching_status into sb from public.submissions where id=b;
  if sa in ('matched','deleted') or sb in ('matched','deleted') then return null; end if;
  insert into public.matches(submission_a_id,submission_b_id,confidence_score) values (a,b,score) returning id into m;
  update public.submissions set matching_status='matched', updated_at=now() where id in (a,b);
  return m;
end $$;
revoke all on function create_match from public, anon, authenticated;
