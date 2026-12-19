-- WorkoutNow: optional cloud sync schema for Supabase.
--
-- Run this once in a new Supabase project (SQL editor) to enable accounts.
-- The app talks to these tables straight from the browser with the anon/publishable key;
-- row-level security makes sure each signed-in user can only see and change their own rows.
-- Column names are camelCase (quoted) for compatibility with WorkoutNow v1 databases.

-- ── Tables ───────────────────────────────────────────────

do $$ begin
  create type "FitnessGoal" as enum ('LOSE_WEIGHT', 'BUILD_MUSCLE', 'STAY_FIT', 'GET_FIT', 'INCREASE_STRENGTH', 'IMPROVE_ENDURANCE');
exception when duplicate_object then null; end $$;

create table if not exists public.users (
  id              text primary key,                  -- auth.users.id
  email           text not null unique,
  "displayName"   text,
  "avatarUrl"     text,
  "weightKg"      double precision,
  "heightCm"      double precision,
  "fitnessGoal"   "FitnessGoal",
  "currentStreak" integer not null default 0,
  "longestStreak" integer not null default 0,
  "lastWorkoutAt" timestamp,
  "createdAt"     timestamp not null default current_timestamp,
  "updatedAt"     timestamp not null default current_timestamp
);

create table if not exists public.workout_sessions (
  id                text primary key default gen_random_uuid()::text,  -- the app uses its own session id
  "userId"          text not null references public.users(id) on delete cascade,
  "exercisesCount"  integer not null default 0,
  "exerciseNames"   text[] default array[]::text[],
  "durationMinutes" integer not null default 0,
  notes             text,                            -- JSON: title, kind, set-by-set detail, cardio zones
  "completedAt"     timestamp not null default current_timestamp,  -- UTC
  "createdAt"       timestamp not null default current_timestamp
);
create index if not exists workout_sessions_user_completed on public.workout_sessions ("userId", "completedAt" desc);

create table if not exists public.session_exercises (
  id             text primary key default gen_random_uuid()::text,
  "sessionId"    text not null references public.workout_sessions(id) on delete cascade,
  "exerciseId"   text not null,
  "exerciseName" text not null,
  sets           integer,
  reps           text,                               -- e.g. "10×60 · 8×62.5"
  "restSeconds"  integer,
  "imageUrl"     text,
  "createdAt"    timestamptz not null default now()
);

create table if not exists public.favorite_exercises (
  id             text primary key default gen_random_uuid()::text,
  "userId"       text not null references public.users(id) on delete cascade,
  "exerciseId"   text not null,
  "exerciseName" text not null,
  "imageUrl"     text,
  "bodyPart"     text,
  "createdAt"    timestamp not null default current_timestamp,
  "updatedAt"    timestamptz not null default now(),
  unique ("userId", "exerciseId")
);

-- ── Row-level security ───────────────────────────────────

alter table public.users              enable row level security;
alter table public.workout_sessions   enable row level security;
alter table public.session_exercises  enable row level security;
alter table public.favorite_exercises enable row level security;

drop policy if exists "users: select own" on public.users;
drop policy if exists "users: insert own" on public.users;
drop policy if exists "users: update own" on public.users;
create policy "users: select own" on public.users for select to authenticated using ((select auth.uid())::text = id);
create policy "users: insert own" on public.users for insert to authenticated with check ((select auth.uid())::text = id);
create policy "users: update own" on public.users for update to authenticated
  using ((select auth.uid())::text = id) with check ((select auth.uid())::text = id);

drop policy if exists "sessions: own" on public.workout_sessions;
create policy "sessions: own" on public.workout_sessions for all to authenticated
  using ((select auth.uid())::text = "userId") with check ((select auth.uid())::text = "userId");

drop policy if exists "session_exercises: via own session" on public.session_exercises;
create policy "session_exercises: via own session" on public.session_exercises for all to authenticated
  using (exists (select 1 from public.workout_sessions ws where ws.id = "sessionId" and ws."userId" = (select auth.uid())::text))
  with check (exists (select 1 from public.workout_sessions ws where ws.id = "sessionId" and ws."userId" = (select auth.uid())::text));

drop policy if exists "favorites: own" on public.favorite_exercises;
create policy "favorites: own" on public.favorite_exercises for all to authenticated
  using ((select auth.uid())::text = "userId") with check ((select auth.uid())::text = "userId");

-- ── Profile row on sign-up ───────────────────────────────

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.users (id, email, "displayName", "avatarUrl")
  values (new.id, new.email, new.raw_user_meta_data->>'display_name', new.raw_user_meta_data->>'avatar_url')
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from anon, authenticated, public;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new."updatedAt" = now();
  return new;
end;
$$;

drop trigger if exists users_updated_at on public.users;
create trigger users_updated_at before update on public.users for each row execute function public.set_updated_at();
drop trigger if exists favorite_exercises_updated_at on public.favorite_exercises;
create trigger favorite_exercises_updated_at before update on public.favorite_exercises for each row execute function public.set_updated_at();
