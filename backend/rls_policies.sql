-- Helper tables
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  name text,
  created_at timestamptz default now()
);

create table if not exists public.user_teams (
  user_id uuid not null,
  team_id uuid not null references public.teams(id),
  primary key (user_id, team_id)
);

-- Enable RLS
alter table public.leads enable row level security;

-- SELECT Policy
create policy leads_select_policy on public.leads
  for select using (
    (
      (auth.jwt() ->> 'role') = 'admin'
      and tenant_id = (auth.jwt() ->> 'tenant_id')::uuid
    )
    or
    (
      (auth.jwt() ->> 'role') = 'counselor'
      and owner_id = (auth.jwt() ->> 'user_id')::uuid
      and tenant_id = (auth.jwt() ->> 'tenant_id')::uuid
    )
    or
    (
      (auth.jwt() ->> 'role') = 'counselor'
      and tenant_id = (auth.jwt() ->> 'tenant_id')::uuid
      and exists (
        select 1 from public.user_teams ut
        where ut.user_id = (auth.jwt() ->> 'user_id')::uuid
        and ut.team_id = leads.team_id
      )
    )
  );

-- INSERT Policy
create policy leads_insert_policy on public.leads
  for insert with check (
    tenant_id = (auth.jwt() ->> 'tenant_id')::uuid
    and (auth.jwt() ->> 'role') in ('admin','counselor')
  );
