create extension if not exists vector;

create table if not exists plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) not null,
  title text not null,
  emoji text not null default '📁',
  created_at timestamptz default now()
);

create table if not exists screenshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) not null,
  asset_id text not null,
  thumbnail_url text,
  title text,
  description text,
  type text check (type in ('event','product','place','contact','other')),
  tags text[] default '{}',
  detected_date date,
  embedding vector(768),
  plan_id uuid references plans(id),
  created_at timestamptz default now(),
  unique(user_id, asset_id)
);

create table if not exists research_results (
  id uuid primary key default gen_random_uuid(),
  screenshot_id uuid references screenshots(id) not null,
  cards jsonb not null default '[]',
  created_at timestamptz default now(),
  unique(screenshot_id)
);

alter table plans enable row level security;
alter table screenshots enable row level security;
alter table research_results enable row level security;

create policy "users_own_plans" on plans for all using (auth.uid() = user_id);
create policy "users_own_screenshots" on screenshots for all using (auth.uid() = user_id);
create policy "users_own_research" on research_results for all
  using (screenshot_id in (select id from screenshots where user_id = auth.uid()));
