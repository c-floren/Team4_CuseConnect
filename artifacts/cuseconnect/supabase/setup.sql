-- CuseConnect database setup.
-- Paste this whole file into the Supabase SQL Editor and click Run.
-- Safe to run more than once: tables and policies are only created if missing,
-- and seed clubs are skipped if a club with that name already exists.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.clubs (
  id          bigint generated always as identity primary key,
  name        text not null unique,
  description text not null,
  -- Matches an option id from quiz question 1 (src/features/quiz/data/quizQuestions.js),
  -- so quiz answers can be matched to clubs later.
  category    text not null check (
    category in ('arts', 'service', 'sports', 'tech', 'business', 'culture', 'media', 'outdoors')
  ),
  tags        text[] not null default '{}',
  meets       text,
  image_url   text,
  created_at  timestamptz not null default now()
);

create table if not exists public.quiz_responses (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  -- Shape mirrors QuizContext answers, e.g.
  -- {"interests": ["tech", "arts"], "workingStyle": "small-team", "commitment": "weekly"}
  answers    jsonb not null
);


-- Cached Gemini club picks, one row per (quiz answers + club list) combination,
-- so the recommend-clubs Edge Function only calls Gemini for new combinations.
-- Holds no student data. RLS is on with no policies: only the Edge Function
-- (service role) can read or write it.
create table if not exists public.quiz_recommendations (
  cache_key       text primary key,
  recommendations jsonb not null, -- [{ "id": 3, "reason": "..." }, ...]
  created_at      timestamptz not null default now()
);

alter table public.quiz_recommendations enable row level security;

-- The recommend-clubs Edge Function runs as service_role. It skips RLS but
-- still needs table privileges, which newer projects don't grant by default.
grant select on public.clubs to service_role;
grant select, insert, update on public.quiz_recommendations to service_role;


-- Events hosted by student organizations
create table if not exists public.events (
  id bigint generated always as identity primary key,
  club_id bigint not null references public.clubs(id) on delete cascade,
  title text not null,
  description text not null,
  event_date timestamptz not null,
  location text not null,
  created_at timestamptz not null default now()
);

create index if not exists events_event_date_idx
  on public.events(event_date);

-- Events are publicly readable
alter table public.events enable row level security;

grant select on public.events to anon, authenticated;

drop policy if exists "Events are readable by everyone"
  on public.events;

create policy "Events are readable by everyone"
  on public.events
  for select
  to anon, authenticated
  using (true);


-- ---------------------------------------------------------------------------
-- Row Level Security
-- The browser uses the public anon key, so these policies are what actually
-- protect the data. Anything not allowed here is denied.
-- ---------------------------------------------------------------------------

alter table public.clubs enable row level security;
alter table public.quiz_responses enable row level security;

-- Table-level access for the app's roles. Newer Supabase projects don't grant
-- this automatically, and without it every request fails with "permission
-- denied" before the policies below are even checked.
grant select on public.clubs to anon, authenticated;
grant insert on public.quiz_responses to anon, authenticated;

-- Anyone can read clubs. No one can edit them from the app (use the dashboard).
drop policy if exists "Clubs are readable by everyone" on public.clubs;
create policy "Clubs are readable by everyone"
  on public.clubs for select
  to anon, authenticated
  using (true);

-- Anyone can submit a quiz response, but can't read, edit, or delete others'.
drop policy if exists "Anyone can submit a quiz response" on public.quiz_responses;
create policy "Anyone can submit a quiz response"
  on public.quiz_responses for insert
  to anon, authenticated
  with check (true);

-- ---------------------------------------------------------------------------
-- Seed data (sample clubs for development, not an official SU list)
-- The first six match the club discovery screen (artifacts/club-discovery_1.html).
-- ---------------------------------------------------------------------------

insert into public.clubs (name, description, category, tags, meets, image_url) values
  ('SU Robotics Club',
   'Students design, build, and compete with robots. No experience needed — just curiosity and a willingness to get hands-on.',
   'tech', '{robotics,engineering,competition}', 'Thursdays, 6 PM · Link Hall',
   'https://picsum.photos/seed/robotics/200'),
  ('Orange Filmworks',
   'A student-run production team that writes, shoots, and edits short films together each semester.',
   'media', '{film,video,storytelling}', 'Tuesdays, 7 PM · Newhouse 3',
   'https://picsum.photos/seed/film/200'),
  ('Cuse Hacks',
   'Syracuse''s student hackathon community. Build projects, learn new tools, and meet other builders on campus.',
   'tech', '{hackathons,coding,projects}', 'Mondays, 8 PM · CST Building',
   'https://picsum.photos/seed/hacks/200'),
  ('SU Outing Club',
   'Weekend hikes, camping trips, and climbing outings around Central New York for students of any experience level.',
   'outdoors', '{hiking,camping,climbing}', 'Weekends · Meet at Schine',
   'https://picsum.photos/seed/outing/200'),
  ('Best Buddies Syracuse',
   'Builds one-to-one friendships between SU students and members of the local community with intellectual disabilities.',
   'service', '{volunteering,community,friendship}', 'Wednesdays, 5 PM · Schine 304A',
   'https://picsum.photos/seed/buddies/200'),
  ('WAER Sports Broadcasting',
   'Student broadcasters calling live Syracuse sports, producing shows, and building a demo reel for the industry.',
   'media', '{broadcasting,sports,radio}', 'Game days · Newhouse Studios',
   'https://picsum.photos/seed/waer/200'),
  ('Orange Investment Group',
   'Students research stocks, pitch ideas, and manage a mock portfolio together. Great prep for finance internships.',
   'business', '{investing,finance,case-competitions}', 'Wednesdays, 7 PM · Whitman School',
   'https://picsum.photos/seed/invest/200'),
  ('Caribbean Student Association',
   'A home away from home celebrating Caribbean culture through food, music, dance, and the annual cultural showcase.',
   'culture', '{heritage,community,events}', 'Fridays, 6 PM · Schine 228',
   'https://picsum.photos/seed/caribbean/200'),
  ('Clay Collective',
   'Open studio nights for wheel throwing and hand building. Beginners welcome — materials provided.',
   'arts', '{ceramics,studio,making}', 'Tuesdays, 6 PM · Comstock Art Facility',
   'https://picsum.photos/seed/clay/200'),
  ('Club Ultimate Frisbee',
   'Competitive and casual ultimate frisbee. Practice on the Quad, travel to tournaments, or just come throw.',
   'sports', '{ultimate,frisbee,intramural}', 'Mon & Thu, 5 PM · Skytop Fields',
   'https://picsum.photos/seed/ultimate/200')
on conflict (name) do nothing;


-- ===========================================================================
-- Forms, club requests, profiles and staff
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- Staff accounts. Make someone staff in the SQL Editor:
--   insert into public.staff (user_id)
--   select id from auth.users where email = 'someone@syr.edu';
-- ---------------------------------------------------------------------------
create table if not exists public.staff (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.staff enable row level security;
grant select on public.staff to authenticated;

drop policy if exists "Users can see their own staff row" on public.staff;
create policy "Users can see their own staff row"
  on public.staff for select
  to authenticated
  using (user_id = auth.uid());

-- security definer so policies can check staff status without exposing the table.
create or replace function public.is_staff()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.staff where user_id = auth.uid());
$$;

grant execute on function public.is_staff() to authenticated;

-- ---------------------------------------------------------------------------
-- Profiles: one row per student, only readable/editable by that student.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id         uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  full_name  text,
  major      text,
  birthdate  date,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
grant select, insert, update on public.profiles to authenticated;

drop policy if exists "Students read their own profile" on public.profiles;
create policy "Students read their own profile"
  on public.profiles for select to authenticated using (id = auth.uid());

drop policy if exists "Students create their own profile" on public.profiles;
create policy "Students create their own profile"
  on public.profiles for insert to authenticated with check (id = auth.uid());

drop policy if exists "Students update their own profile" on public.profiles;
create policy "Students update their own profile"
  on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- ---------------------------------------------------------------------------
-- Events: signed-in students can post events (Event Request form).
-- ---------------------------------------------------------------------------
alter table public.events
  add column if not exists created_by uuid default auth.uid() references auth.users(id) on delete set null;
alter table public.events add column if not exists category text;

grant insert on public.events to authenticated;

drop policy if exists "Signed-in students can post events" on public.events;
create policy "Signed-in students can post events"
  on public.events for insert
  to authenticated
  with check (created_by = auth.uid());

-- ---------------------------------------------------------------------------
-- Club requests (Start a Club). Students see their own; staff see all and
-- review them with review_club_request(), which adds approved clubs to `clubs`.
-- ---------------------------------------------------------------------------
create table if not exists public.club_requests (
  id                bigint generated always as identity primary key,
  submitted_by      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name              text not null,
  description       text not null,
  category          text not null check (
    category in ('arts', 'service', 'sports', 'tech', 'business', 'culture', 'media', 'outdoors')
  ),
  leadership        jsonb not null,          -- [{ "name": "...", "email": "...@syr.edu" }, ...]
  advisor           text not null,
  contact_email     text not null,
  meeting           text,
  social            text,
  constitution_name text,                    -- file name only; no file storage yet
  status            text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at        timestamptz not null default now(),
  reviewed_at       timestamptz
);

alter table public.club_requests enable row level security;
grant select, insert on public.club_requests to authenticated;

drop policy if exists "Students submit club requests" on public.club_requests;
create policy "Students submit club requests"
  on public.club_requests for insert to authenticated
  with check (submitted_by = auth.uid() and status = 'pending');

drop policy if exists "Students see their requests, staff see all" on public.club_requests;
create policy "Students see their requests, staff see all"
  on public.club_requests for select to authenticated
  using (submitted_by = auth.uid() or public.is_staff());

create or replace function public.review_club_request(request_id bigint, approve boolean)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  r public.club_requests;
begin
  if not public.is_staff() then
    raise exception 'Only staff can review club requests';
  end if;

  update public.club_requests
     set status = case when approve then 'approved' else 'rejected' end,
         reviewed_at = now()
   where id = request_id and status = 'pending'
  returning * into r;

  if not found then
    raise exception 'Club request % not found or already reviewed', request_id;
  end if;

  if approve then
    insert into public.clubs (name, description, category, meets)
    values (r.name, r.description, r.category, r.meeting)
    on conflict (name) do nothing;
  end if;
end;
$$;

grant execute on function public.review_club_request(bigint, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- Funding requests. Students see their own; staff see all and review them.
-- ---------------------------------------------------------------------------
create table if not exists public.funding_requests (
  id             bigint generated always as identity primary key,
  submitted_by   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  club_id        bigint not null references public.clubs(id) on delete cascade,
  requester_name text not null,
  email          text not null,
  event_name     text not null,
  purpose        text not null,
  funding_source text not null check (funding_source in ('fundraising', 'student-engagement')),
  needed_by      date not null,
  items          jsonb not null,             -- [{ "description": "...", "amount": 12.5 }, ...]
  total          numeric(10, 2) not null,
  links          text[] not null default '{}',
  file_names     text[] not null default '{}',
  status         text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at     timestamptz not null default now(),
  reviewed_at    timestamptz
);

alter table public.funding_requests enable row level security;
grant select, insert on public.funding_requests to authenticated;

drop policy if exists "Students submit funding requests" on public.funding_requests;
create policy "Students submit funding requests"
  on public.funding_requests for insert to authenticated
  with check (submitted_by = auth.uid() and status = 'pending');

drop policy if exists "Students see their funding requests, staff see all" on public.funding_requests;
create policy "Students see their funding requests, staff see all"
  on public.funding_requests for select to authenticated
  using (submitted_by = auth.uid() or public.is_staff());

create or replace function public.review_funding_request(request_id bigint, approve boolean)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_staff() then
    raise exception 'Only staff can review funding requests';
  end if;

  update public.funding_requests
     set status = case when approve then 'approved' else 'rejected' end,
         reviewed_at = now()
   where id = request_id and status = 'pending';

  if not found then
    raise exception 'Funding request % not found or already reviewed', request_id;
  end if;
end;
$$;

grant execute on function public.review_funding_request(bigint, boolean) to authenticated;
