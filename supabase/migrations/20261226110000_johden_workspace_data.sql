-- Per-user Johden AI workspace persistence.
-- Apply only to the dedicated JohdenAI Supabase project, not CIU CRM or JBCS Finance.
create table if not exists public.johden_workspace_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  prospects jsonb not null default '[]'::jsonb,
  drafts jsonb not null default '[]'::jsonb,
  tasks jsonb not null default '[]'::jsonb,
  activity_log jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  constraint johden_workspace_data_prospects_array check (jsonb_typeof(prospects) = 'array'),
  constraint johden_workspace_data_drafts_array check (jsonb_typeof(drafts) = 'array'),
  constraint johden_workspace_data_tasks_array check (jsonb_typeof(tasks) = 'array'),
  constraint johden_workspace_data_activity_log_array check (jsonb_typeof(activity_log) = 'array')
);

alter table public.johden_workspace_data enable row level security;

drop policy if exists "Users can read own Johden workspace" on public.johden_workspace_data;
create policy "Users can read own Johden workspace"
  on public.johden_workspace_data for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can create own Johden workspace" on public.johden_workspace_data;
create policy "Users can create own Johden workspace"
  on public.johden_workspace_data for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own Johden workspace" on public.johden_workspace_data;
create policy "Users can update own Johden workspace"
  on public.johden_workspace_data for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update on public.johden_workspace_data to authenticated;
