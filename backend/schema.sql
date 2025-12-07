create extension if not exists pgcrypto;

-- LEADS
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  owner_id uuid,
  team_id uuid,
  stage text,
  data jsonb default '{}'::jsonb,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create index if not exists idx_leads_tenant_id on public.leads (tenant_id);
create index if not exists idx_leads_owner_id on public.leads (owner_id);
create index if not exists idx_leads_stage on public.leads (stage);
create index if not exists idx_leads_created_at on public.leads (created_at);

-- APPLICATIONS
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  lead_id uuid not null references public.leads(id),
  status text,
  data jsonb default '{}'::jsonb,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create index if not exists idx_applications_tenant_id on public.applications (tenant_id);
create index if not exists idx_applications_lead_id on public.applications (lead_id);

-- TASKS
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  application_id uuid not null references public.applications(id),
  type text not null,
  status text default 'pending',
  due_at timestamptz not null,
  payload jsonb default '{}'::jsonb,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  check (due_at >= created_at)
);

alter table public.tasks
  add constraint tasks_type_check check (type in ('call','email','review'));

create index if not exists idx_tasks_tenant_id on public.tasks (tenant_id);
create index if not exists idx_tasks_due_at on public.tasks (due_at);
create index if not exists idx_tasks_status on public.tasks (status);

-- AUTO UPDATE updated_at
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.upd
