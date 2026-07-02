-- =========================================================================
-- NutriHealth AI — Supabase / PostgreSQL Schema
-- ---------------------------------------------------------------------
-- HOW TO RUN:
--   1. Open your Supabase project → SQL Editor → New query.
--   2. Paste this whole file and click "Run".
--   3. This creates every table, enables Row Level Security (RLS), and
--      adds policies so each user can only see/edit their own data.
-- =========================================================================

-- Extension needed for gen_random_uuid()
create extension if not exists "pgcrypto";

-- =========================================================================
-- 1. USERS  (profile data — separate from Supabase's built-in auth.users)
-- =========================================================================
create table if not exists public.users (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text not null,
  email       text not null,
  age         int,
  gender      text check (gender in ('male', 'female', 'other')),
  height      numeric,   -- cm
  weight      numeric,   -- kg
  created_at  timestamptz default now()
);

alter table public.users enable row level security;

create policy "Users can view their own profile"
  on public.users for select using (auth.uid() = id);
create policy "Users can update their own profile"
  on public.users for update using (auth.uid() = id);
create policy "Users can insert their own profile"
  on public.users for insert with check (auth.uid() = id);

-- Auto-create a public.users row whenever someone signs up via Supabase Auth.
-- This is a safety net alongside the insert done in js/auth.js.
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', 'User'), new.email)
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- =========================================================================
-- 2. BMI LOGS
-- =========================================================================
create table if not exists public.bmi_logs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references public.users(id) on delete cascade,
  height      numeric not null,
  weight      numeric not null,
  bmi         numeric not null,
  category    text not null,
  created_at  timestamptz default now()
);

alter table public.bmi_logs enable row level security;
create policy "Users manage their own bmi logs"
  on public.bmi_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- =========================================================================
-- 3. SYMPTOM LOGS
-- =========================================================================
create table if not exists public.symptom_logs (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid references public.users(id) on delete cascade,
  symptoms              text[] not null,
  possible_conditions   text[] ,
  recommendations       text,
  created_at            timestamptz default now()
);

alter table public.symptom_logs enable row level security;
create policy "Users manage their own symptom logs"
  on public.symptom_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- =========================================================================
-- 4. WATER LOGS
-- =========================================================================
create table if not exists public.water_logs (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid references public.users(id) on delete cascade,
  recommended_water   numeric not null, -- ml
  consumed_water      numeric default 0, -- ml
  log_date            date default current_date,
  created_at          timestamptz default now()
);

alter table public.water_logs enable row level security;
create policy "Users manage their own water logs"
  on public.water_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- =========================================================================
-- 5. MEDICINE REMINDERS
-- =========================================================================
create table if not exists public.medicine_reminders (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid references public.users(id) on delete cascade,
  medicine_name  text not null,
  dosage         text,
  time           time not null,
  frequency      text not null, -- e.g. 'Daily', 'Twice a day', 'Weekly'
  created_at     timestamptz default now()
);

alter table public.medicine_reminders enable row level security;
create policy "Users manage their own medicine reminders"
  on public.medicine_reminders for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- =========================================================================
-- 6. SLEEP LOGS
-- =========================================================================
create table if not exists public.sleep_logs (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references public.users(id) on delete cascade,
  sleep_hours   numeric not null,
  stress_level  int check (stress_level between 1 and 10),
  created_at    timestamptz default now()
);

alter table public.sleep_logs enable row level security;
create policy "Users manage their own sleep logs"
  on public.sleep_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- =========================================================================
-- 7. FOOD SCANS
-- =========================================================================
create table if not exists public.food_scans (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references public.users(id) on delete cascade,
  food_name   text not null,
  calories    numeric,
  protein     numeric,
  carbs       numeric,
  fat         numeric,
  image_url   text,
  created_at  timestamptz default now()
);

alter table public.food_scans enable row level security;
create policy "Users manage their own food scans"
  on public.food_scans for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- =========================================================================
-- 8. NUTRITION PLANS  (results from the Nutrition Recommendation module)
-- =========================================================================
create table if not exists public.nutrition_plans (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references public.users(id) on delete cascade,
  goal        text not null,
  calories    numeric not null,
  protein_g   numeric not null,
  carbs_g     numeric not null,
  fat_g       numeric not null,
  created_at  timestamptz default now()
);

alter table public.nutrition_plans enable row level security;
create policy "Users manage their own nutrition plans"
  on public.nutrition_plans for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- =========================================================================
-- 9. DIET PLANS  (generated meal plans)
-- =========================================================================
create table if not exists public.diet_plans (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references public.users(id) on delete cascade,
  goal        text not null,
  breakfast   text,
  lunch       text,
  dinner      text,
  snacks      text,
  created_at  timestamptz default now()
);

alter table public.diet_plans enable row level security;
create policy "Users manage their own diet plans"
  on public.diet_plans for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- =========================================================================
-- DONE
-- After running this file, go to Authentication → Providers and make
-- sure "Email" is enabled. Optionally disable "Confirm email" while
-- you are developing, so new accounts can log in immediately.
-- =========================================================================
