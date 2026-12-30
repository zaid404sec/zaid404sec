-- Additive AI Marketing CRM schema for the existing Prime Auto Care workspace.
-- This migration is source-controlled only. Do not apply to production until Owner review,
-- verified backup, and isolated RLS tests are complete.
begin;

-- Fail-closed release gate. This migration must not be applied until the
-- Owner backup, isolated validation, restore rehearsal and explicit approval
-- references have been independently verified by the release operator.
do $release_gate$
declare
  v_backup_sha text := current_setting('app.pac_verified_backup_sha256', true);
  v_staging_sha text := current_setting('app.pac_staging_validation_sha256', true);
  v_restore_verified text := current_setting('app.pac_restore_rehearsal_verified', true);
  v_secure_model text := current_setting('app.pac_owner_approved_secure_lead_model', true);
  v_owner_approval text := current_setting('app.pac_owner_approval_reference', true);
begin
  if coalesce(v_backup_sha, '') !~ '^[A-Fa-f0-9]{64}
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 120),
  phone text not null check (length(btrim(phone)) between 8 and 20),
  email text,
  source text not null check (source in ('Vercel_Main','Vercel_Booking','Instagram_DM','Local_Scraper','WhatsApp_Inbound','App','Referral','Walk_In','Campaign','Imported')),
  source_reference text,
  landing_page text,
  interested_service text,
  vehicle_type text,
  vehicle_number text,
  status text not null default 'New' check (status in ('New','AI_Explained','Interested','Booked','Converted','Review_Requested','Not_Interested','Invalid','Do_Not_Contact')),
  ai_summary text,
  whatsapp_opt_in boolean not null default false,
  whatsapp_opt_in_at timestamptz,
  whatsapp_opt_in_source text,
  whatsapp_opt_out_at timestamptz,
  instagram_opt_in boolean not null default false,
  sms_opt_in boolean not null default false,
  email_opt_in boolean not null default false,
  consent_policy_version text,
  customer_id text,
  assigned_to uuid references auth.users(id) on delete set null,
  last_contacted_at timestamptz,
  next_followup_at timestamptz,
  converted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint marketing_leads_whatsapp_opt_out_consistency check (whatsapp_opt_out_at is null or whatsapp_opt_in = false)
);

create unique index if not exists marketing_leads_workspace_phone_uq
  on public.marketing_leads(workspace_id, phone);
create index if not exists marketing_leads_workspace_created_idx
  on public.marketing_leads(workspace_id, created_at desc);
create index if not exists marketing_leads_workspace_status_idx
  on public.marketing_leads(workspace_id, status, created_at desc);
create index if not exists marketing_leads_workspace_source_idx
  on public.marketing_leads(workspace_id, source, created_at desc);
create index if not exists marketing_leads_due_followup_idx
  on public.marketing_leads(workspace_id, next_followup_at)
  where next_followup_at is not null and whatsapp_opt_in = true and whatsapp_opt_out_at is null;

create table if not exists public.agent_activity_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete cascade,
  run_id uuid,
  agent_name text not null default 'Prime Auto Care Local Agent',
  actor_type text not null default 'system' check (actor_type in ('system','local_agent','owner','staff')),
  action_type text not null check (action_type in ('AD_REACHED','AI_EXPLAINED','LEAD_INTERESTED','FOLLOWUP_SENT','REVIEW_SENT','IG_POSTED','WHATSAPP_OPT_OUT','LEAD_CREATED','CAMPAIGN_DRAFTED','OWNER_APPROVED','JOB_FAILED','RUNNER_HEARTBEAT')),
  status text not null default 'succeeded' check (status in ('queued','started','succeeded','failed','skipped','awaiting_approval')),
  lead_id uuid references public.marketing_leads(id) on delete set null,
  communication_job_id uuid references public.pac_communication_jobs(id) on delete set null,
  description text not null check (length(btrim(description)) between 1 and 1000),
  details jsonb not null default '{}'::jsonb,
  error_code text,
  error_message text,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists agent_activity_logs_workspace_created_idx
  on public.agent_activity_logs(workspace_id, created_at desc);
create index if not exists agent_activity_logs_workspace_action_idx
  on public.agent_activity_logs(workspace_id, action_type, created_at desc);
create index if not exists agent_activity_logs_lead_idx
  on public.agent_activity_logs(workspace_id, lead_id, created_at desc);

-- One-time local Windows runner pairing. Only the hash is stored server-side.
create table if not exists public.pac_local_runner_pairs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete restrict,
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64} enable row level security;
alter table public.agent_activity_logs enable row level security;

revoke all on public.marketing_leads from anon;
revoke all on public.agent_activity_logs from anon;
revoke all on public.marketing_leads from authenticated;
revoke all on public.agent_activity_logs from authenticated;
grant select, update on public.marketing_leads to authenticated;
grant select on public.agent_activity_logs to authenticated;
grant all on public.marketing_leads to service_role;
grant all on public.agent_activity_logs to service_role;

drop policy if exists marketing_leads_owner_read on public.marketing_leads;
create policy marketing_leads_owner_read on public.marketing_leads
for select to authenticated
using (
  exists (
    select 1 from public.washdesk_workspaces w
    where w.id = marketing_leads.workspace_id
      and w.owner_auth_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id = marketing_leads.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
);

drop policy if exists marketing_leads_owner_update on public.marketing_leads;
create policy marketing_leads_owner_update on public.marketing_leads
for update to authenticated
using (
  exists (
    select 1 from public.washdesk_workspaces w
    where w.id = marketing_leads.workspace_id
      and w.owner_auth_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id = marketing_leads.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
)
with check (
  exists (
    select 1 from public.washdesk_workspaces w
    where w.id = marketing_leads.workspace_id
      and w.owner_auth_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id = marketing_leads.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
);

drop policy if exists agent_activity_logs_owner_read on public.agent_activity_logs;
create policy agent_activity_logs_owner_read on public.agent_activity_logs
for select to authenticated
using (
  exists (
    select 1 from public.washdesk_workspaces w
    where w.id = agent_activity_logs.workspace_id
      and w.owner_auth_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id = agent_activity_logs.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
);

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='marketing_leads') then
      alter publication supabase_realtime add table public.marketing_leads;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='agent_activity_logs') then
      alter publication supabase_realtime add table public.agent_activity_logs;
    end if;
  end if;
end $$;

commit;
 then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: verified Owner Cloud Backup SHA-256 is missing or invalid.';
  end if;
  if coalesce(v_staging_sha, '') !~ '^[A-Fa-f0-9]{64}
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 120),
  phone text not null check (length(btrim(phone)) between 8 and 20),
  email text,
  source text not null check (source in ('Vercel_Main','Vercel_Booking','Instagram_DM','Local_Scraper','WhatsApp_Inbound','App','Referral','Walk_In','Campaign','Imported')),
  source_reference text,
  landing_page text,
  interested_service text,
  vehicle_type text,
  vehicle_number text,
  status text not null default 'New' check (status in ('New','AI_Explained','Interested','Booked','Converted','Review_Requested','Not_Interested','Invalid','Do_Not_Contact')),
  ai_summary text,
  whatsapp_opt_in boolean not null default false,
  whatsapp_opt_in_at timestamptz,
  whatsapp_opt_in_source text,
  whatsapp_opt_out_at timestamptz,
  instagram_opt_in boolean not null default false,
  sms_opt_in boolean not null default false,
  email_opt_in boolean not null default false,
  consent_policy_version text,
  customer_id text,
  assigned_to uuid references auth.users(id) on delete set null,
  last_contacted_at timestamptz,
  next_followup_at timestamptz,
  converted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint marketing_leads_whatsapp_opt_out_consistency check (whatsapp_opt_out_at is null or whatsapp_opt_in = false)
);

create unique index if not exists marketing_leads_workspace_phone_uq
  on public.marketing_leads(workspace_id, phone);
create index if not exists marketing_leads_workspace_created_idx
  on public.marketing_leads(workspace_id, created_at desc);
create index if not exists marketing_leads_workspace_status_idx
  on public.marketing_leads(workspace_id, status, created_at desc);
create index if not exists marketing_leads_workspace_source_idx
  on public.marketing_leads(workspace_id, source, created_at desc);
create index if not exists marketing_leads_due_followup_idx
  on public.marketing_leads(workspace_id, next_followup_at)
  where next_followup_at is not null and whatsapp_opt_in = true and whatsapp_opt_out_at is null;

create table if not exists public.agent_activity_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete cascade,
  run_id uuid,
  agent_name text not null default 'Prime Auto Care Local Agent',
  actor_type text not null default 'system' check (actor_type in ('system','local_agent','owner','staff')),
  action_type text not null check (action_type in ('AD_REACHED','AI_EXPLAINED','LEAD_INTERESTED','FOLLOWUP_SENT','REVIEW_SENT','IG_POSTED','WHATSAPP_OPT_OUT','LEAD_CREATED','CAMPAIGN_DRAFTED','OWNER_APPROVED','JOB_FAILED','RUNNER_HEARTBEAT')),
  status text not null default 'succeeded' check (status in ('queued','started','succeeded','failed','skipped','awaiting_approval')),
  lead_id uuid references public.marketing_leads(id) on delete set null,
  communication_job_id uuid references public.pac_communication_jobs(id) on delete set null,
  description text not null check (length(btrim(description)) between 1 and 1000),
  details jsonb not null default '{}'::jsonb,
  error_code text,
  error_message text,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists agent_activity_logs_workspace_created_idx
  on public.agent_activity_logs(workspace_id, created_at desc);
create index if not exists agent_activity_logs_workspace_action_idx
  on public.agent_activity_logs(workspace_id, action_type, created_at desc);
create index if not exists agent_activity_logs_lead_idx
  on public.agent_activity_logs(workspace_id, lead_id, created_at desc);

alter table public.marketing_leads enable row level security;
alter table public.agent_activity_logs enable row level security;

revoke all on public.marketing_leads from anon;
revoke all on public.agent_activity_logs from anon;
revoke all on public.marketing_leads from authenticated;
revoke all on public.agent_activity_logs from authenticated;
grant select, update on public.marketing_leads to authenticated;
grant select on public.agent_activity_logs to authenticated;
grant all on public.marketing_leads to service_role;
grant all on public.agent_activity_logs to service_role;

drop policy if exists marketing_leads_owner_read on public.marketing_leads;
create policy marketing_leads_owner_read on public.marketing_leads
for select to authenticated
using (
  exists (
    select 1 from public.washdesk_workspaces w
    where w.id = marketing_leads.workspace_id
      and w.owner_auth_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id = marketing_leads.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
);

drop policy if exists marketing_leads_owner_update on public.marketing_leads;
create policy marketing_leads_owner_update on public.marketing_leads
for update to authenticated
using (
  exists (
    select 1 from public.washdesk_workspaces w
    where w.id = marketing_leads.workspace_id
      and w.owner_auth_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id = marketing_leads.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
)
with check (
  exists (
    select 1 from public.washdesk_workspaces w
    where w.id = marketing_leads.workspace_id
      and w.owner_auth_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id = marketing_leads.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
);

drop policy if exists agent_activity_logs_owner_read on public.agent_activity_logs;
create policy agent_activity_logs_owner_read on public.agent_activity_logs
for select to authenticated
using (
  exists (
    select 1 from public.washdesk_workspaces w
    where w.id = agent_activity_logs.workspace_id
      and w.owner_auth_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id = agent_activity_logs.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
);

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='marketing_leads') then
      alter publication supabase_realtime add table public.marketing_leads;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='agent_activity_logs') then
      alter publication supabase_realtime add table public.agent_activity_logs;
    end if;
  end if;
end $$;

commit;
 then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: isolated CRM validation SHA-256 is missing or invalid.';
  end if;
  if upper(coalesce(v_restore_verified, '')) <> 'YES' then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: isolated backup restore rehearsal is not verified.';
  end if;
  if upper(coalesce(v_secure_model, '')) <> 'APPROVED' then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: Owner has not approved the exact least-privilege local-runner access model.';
  end if;
  if length(btrim(coalesce(v_owner_approval, ''))) < 8
     or upper(btrim(v_owner_approval)) in ('REQUIRED', 'PENDING', 'NOT APPROVED') then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: explicit Owner approval reference is missing.';
  end if;
end
$release_gate$;

create table if not exists public.marketing_leads (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 120),
  phone text not null check (length(btrim(phone)) between 8 and 20),
  email text,
  source text not null check (source in ('Vercel_Main','Vercel_Booking','Instagram_DM','Local_Scraper','WhatsApp_Inbound','App','Referral','Walk_In','Campaign','Imported')),
  source_reference text,
  landing_page text,
  interested_service text,
  vehicle_type text,
  vehicle_number text,
  status text not null default 'New' check (status in ('New','AI_Explained','Interested','Booked','Converted','Review_Requested','Not_Interested','Invalid','Do_Not_Contact')),
  ai_summary text,
  whatsapp_opt_in boolean not null default false,
  whatsapp_opt_in_at timestamptz,
  whatsapp_opt_in_source text,
  whatsapp_opt_out_at timestamptz,
  instagram_opt_in boolean not null default false,
  sms_opt_in boolean not null default false,
  email_opt_in boolean not null default false,
  consent_policy_version text,
  customer_id text,
  assigned_to uuid references auth.users(id) on delete set null,
  last_contacted_at timestamptz,
  next_followup_at timestamptz,
  converted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint marketing_leads_whatsapp_opt_out_consistency check (whatsapp_opt_out_at is null or whatsapp_opt_in = false)
);

create unique index if not exists marketing_leads_workspace_phone_uq
  on public.marketing_leads(workspace_id, phone);
create index if not exists marketing_leads_workspace_created_idx
  on public.marketing_leads(workspace_id, created_at desc);
create index if not exists marketing_leads_workspace_status_idx
  on public.marketing_leads(workspace_id, status, created_at desc);
create index if not exists marketing_leads_workspace_source_idx
  on public.marketing_leads(workspace_id, source, created_at desc);
create index if not exists marketing_leads_due_followup_idx
  on public.marketing_leads(workspace_id, next_followup_at)
  where next_followup_at is not null and whatsapp_opt_in = true and whatsapp_opt_out_at is null;

create table if not exists public.agent_activity_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete cascade,
  run_id uuid,
  agent_name text not null default 'Prime Auto Care Local Agent',
  actor_type text not null default 'system' check (actor_type in ('system','local_agent','owner','staff')),
  action_type text not null check (action_type in ('AD_REACHED','AI_EXPLAINED','LEAD_INTERESTED','FOLLOWUP_SENT','REVIEW_SENT','IG_POSTED','WHATSAPP_OPT_OUT','LEAD_CREATED','CAMPAIGN_DRAFTED','OWNER_APPROVED','JOB_FAILED','RUNNER_HEARTBEAT')),
  status text not null default 'succeeded' check (status in ('queued','started','succeeded','failed','skipped','awaiting_approval')),
  lead_id uuid references public.marketing_leads(id) on delete set null,
  communication_job_id uuid references public.pac_communication_jobs(id) on delete set null,
  description text not null check (length(btrim(description)) between 1 and 1000),
  details jsonb not null default '{}'::jsonb,
  error_code text,
  error_message text,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists agent_activity_logs_workspace_created_idx
  on public.agent_activity_logs(workspace_id, created_at desc);
create index if not exists agent_activity_logs_workspace_action_idx
  on public.agent_activity_logs(workspace_id, action_type, created_at desc);
create index if not exists agent_activity_logs_lead_idx
  on public.agent_activity_logs(workspace_id, lead_id, created_at desc);

alter table public.marketing_leads enable row level security;
alter table public.agent_activity_logs enable row level security;

revoke all on public.marketing_leads from anon;
revoke all on public.agent_activity_logs from anon;
revoke all on public.marketing_leads from authenticated;
revoke all on public.agent_activity_logs from authenticated;
grant select, update on public.marketing_leads to authenticated;
grant select on public.agent_activity_logs to authenticated;
grant all on public.marketing_leads to service_role;
grant all on public.agent_activity_logs to service_role;

drop policy if exists marketing_leads_owner_read on public.marketing_leads;
create policy marketing_leads_owner_read on public.marketing_leads
for select to authenticated
using (
  exists (
    select 1 from public.washdesk_workspaces w
    where w.id = marketing_leads.workspace_id
      and w.owner_auth_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id = marketing_leads.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
);

drop policy if exists marketing_leads_owner_update on public.marketing_leads;
create policy marketing_leads_owner_update on public.marketing_leads
for update to authenticated
using (
  exists (
    select 1 from public.washdesk_workspaces w
    where w.id = marketing_leads.workspace_id
      and w.owner_auth_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id = marketing_leads.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
)
with check (
  exists (
    select 1 from public.washdesk_workspaces w
    where w.id = marketing_leads.workspace_id
      and w.owner_auth_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id = marketing_leads.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
);

drop policy if exists agent_activity_logs_owner_read on public.agent_activity_logs;
create policy agent_activity_logs_owner_read on public.agent_activity_logs
for select to authenticated
using (
  exists (
    select 1 from public.washdesk_workspaces w
    where w.id = agent_activity_logs.workspace_id
      and w.owner_auth_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id = agent_activity_logs.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
);

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='marketing_leads') then
      alter publication supabase_realtime add table public.marketing_leads;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='agent_activity_logs') then
      alter publication supabase_realtime add table public.agent_activity_logs;
    end if;
  end if;
end $$;

commit;
),
  device_label text not null default 'Prime Auto Care Windows PC'
    check (length(btrim(device_label)) between 1 and 120),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  last_seen_at timestamptz
);
create index if not exists pac_local_runner_pairs_workspace_active_idx
  on public.pac_local_runner_pairs(workspace_id,expires_at desc)
  where revoked_at is null;
alter table public.pac_local_runner_pairs enable row level security;
alter table public.pac_local_runner_pairs force row level security;
revoke all on table public.pac_local_runner_pairs from public,anon,authenticated;
grant all on table public.pac_local_runner_pairs to service_role;

alter table public.marketing_leads enable row level security;
alter table public.agent_activity_logs enable row level security;

revoke all on public.marketing_leads from anon;
revoke all on public.agent_activity_logs from anon;
revoke all on public.marketing_leads from authenticated;
revoke all on public.agent_activity_logs from authenticated;
grant select, update on public.marketing_leads to authenticated;
grant select on public.agent_activity_logs to authenticated;
grant all on public.marketing_leads to service_role;
grant all on public.agent_activity_logs to service_role;

drop policy if exists marketing_leads_owner_read on public.marketing_leads;
create policy marketing_leads_owner_read on public.marketing_leads
for select to authenticated
using (
  exists (
    select 1 from public.washdesk_workspaces w
    where w.id = marketing_leads.workspace_id
      and w.owner_auth_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id = marketing_leads.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
);

drop policy if exists marketing_leads_owner_update on public.marketing_leads;
create policy marketing_leads_owner_update on public.marketing_leads
for update to authenticated
using (
  exists (
    select 1 from public.washdesk_workspaces w
    where w.id = marketing_leads.workspace_id
      and w.owner_auth_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id = marketing_leads.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
)
with check (
  exists (
    select 1 from public.washdesk_workspaces w
    where w.id = marketing_leads.workspace_id
      and w.owner_auth_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id = marketing_leads.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
);

drop policy if exists agent_activity_logs_owner_read on public.agent_activity_logs;
create policy agent_activity_logs_owner_read on public.agent_activity_logs
for select to authenticated
using (
  exists (
    select 1 from public.washdesk_workspaces w
    where w.id = agent_activity_logs.workspace_id
      and w.owner_auth_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id = agent_activity_logs.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
);

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='marketing_leads') then
      alter publication supabase_realtime add table public.marketing_leads;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='agent_activity_logs') then
      alter publication supabase_realtime add table public.agent_activity_logs;
    end if;
  end if;
end $$;

commit;
 then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: verified Owner Cloud Backup SHA-256 is missing or invalid.';
  end if;
  if coalesce(v_staging_sha, '') !~ '^[A-Fa-f0-9]{64}
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 120),
  phone text not null check (length(btrim(phone)) between 8 and 20),
  email text,
  source text not null check (source in ('Vercel_Main','Vercel_Booking','Instagram_DM','Local_Scraper','WhatsApp_Inbound','App','Referral','Walk_In','Campaign','Imported')),
  source_reference text,
  landing_page text,
  interested_service text,
  vehicle_type text,
  vehicle_number text,
  status text not null default 'New' check (status in ('New','AI_Explained','Interested','Booked','Converted','Review_Requested','Not_Interested','Invalid','Do_Not_Contact')),
  ai_summary text,
  whatsapp_opt_in boolean not null default false,
  whatsapp_opt_in_at timestamptz,
  whatsapp_opt_in_source text,
  whatsapp_opt_out_at timestamptz,
  instagram_opt_in boolean not null default false,
  sms_opt_in boolean not null default false,
  email_opt_in boolean not null default false,
  consent_policy_version text,
  customer_id text,
  assigned_to uuid references auth.users(id) on delete set null,
  last_contacted_at timestamptz,
  next_followup_at timestamptz,
  converted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint marketing_leads_whatsapp_opt_out_consistency check (whatsapp_opt_out_at is null or whatsapp_opt_in = false)
);

create unique index if not exists marketing_leads_workspace_phone_uq
  on public.marketing_leads(workspace_id, phone);
create index if not exists marketing_leads_workspace_created_idx
  on public.marketing_leads(workspace_id, created_at desc);
create index if not exists marketing_leads_workspace_status_idx
  on public.marketing_leads(workspace_id, status, created_at desc);
create index if not exists marketing_leads_workspace_source_idx
  on public.marketing_leads(workspace_id, source, created_at desc);
create index if not exists marketing_leads_due_followup_idx
  on public.marketing_leads(workspace_id, next_followup_at)
  where next_followup_at is not null and whatsapp_opt_in = true and whatsapp_opt_out_at is null;

create table if not exists public.agent_activity_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete cascade,
  run_id uuid,
  agent_name text not null default 'Prime Auto Care Local Agent',
  actor_type text not null default 'system' check (actor_type in ('system','local_agent','owner','staff')),
  action_type text not null check (action_type in ('AD_REACHED','AI_EXPLAINED','LEAD_INTERESTED','FOLLOWUP_SENT','REVIEW_SENT','IG_POSTED','WHATSAPP_OPT_OUT','LEAD_CREATED','CAMPAIGN_DRAFTED','OWNER_APPROVED','JOB_FAILED','RUNNER_HEARTBEAT')),
  status text not null default 'succeeded' check (status in ('queued','started','succeeded','failed','skipped','awaiting_approval')),
  lead_id uuid references public.marketing_leads(id) on delete set null,
  communication_job_id uuid references public.pac_communication_jobs(id) on delete set null,
  description text not null check (length(btrim(description)) between 1 and 1000),
  details jsonb not null default '{}'::jsonb,
  error_code text,
  error_message text,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists agent_activity_logs_workspace_created_idx
  on public.agent_activity_logs(workspace_id, created_at desc);
create index if not exists agent_activity_logs_workspace_action_idx
  on public.agent_activity_logs(workspace_id, action_type, created_at desc);
create index if not exists agent_activity_logs_lead_idx
  on public.agent_activity_logs(workspace_id, lead_id, created_at desc);

alter table public.marketing_leads enable row level security;
alter table public.agent_activity_logs enable row level security;

revoke all on public.marketing_leads from anon;
revoke all on public.agent_activity_logs from anon;
revoke all on public.marketing_leads from authenticated;
revoke all on public.agent_activity_logs from authenticated;
grant select, update on public.marketing_leads to authenticated;
grant select on public.agent_activity_logs to authenticated;
grant all on public.marketing_leads to service_role;
grant all on public.agent_activity_logs to service_role;

drop policy if exists marketing_leads_owner_read on public.marketing_leads;
create policy marketing_leads_owner_read on public.marketing_leads
for select to authenticated
using (
  exists (
    select 1 from public.washdesk_workspaces w
    where w.id = marketing_leads.workspace_id
      and w.owner_auth_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id = marketing_leads.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
);

drop policy if exists marketing_leads_owner_update on public.marketing_leads;
create policy marketing_leads_owner_update on public.marketing_leads
for update to authenticated
using (
  exists (
    select 1 from public.washdesk_workspaces w
    where w.id = marketing_leads.workspace_id
      and w.owner_auth_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id = marketing_leads.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
)
with check (
  exists (
    select 1 from public.washdesk_workspaces w
    where w.id = marketing_leads.workspace_id
      and w.owner_auth_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id = marketing_leads.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
);

drop policy if exists agent_activity_logs_owner_read on public.agent_activity_logs;
create policy agent_activity_logs_owner_read on public.agent_activity_logs
for select to authenticated
using (
  exists (
    select 1 from public.washdesk_workspaces w
    where w.id = agent_activity_logs.workspace_id
      and w.owner_auth_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id = agent_activity_logs.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
);

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='marketing_leads') then
      alter publication supabase_realtime add table public.marketing_leads;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='agent_activity_logs') then
      alter publication supabase_realtime add table public.agent_activity_logs;
    end if;
  end if;
end $$;

commit;
 then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: isolated CRM validation SHA-256 is missing or invalid.';
  end if;
  if upper(coalesce(v_restore_verified, '')) <> 'YES' then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: isolated backup restore rehearsal is not verified.';
  end if;
  if upper(coalesce(v_secure_model, '')) <> 'APPROVED' then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: Owner has not approved the exact least-privilege local-runner access model.';
  end if;
  if length(btrim(coalesce(v_owner_approval, ''))) < 8
     or upper(btrim(v_owner_approval)) in ('REQUIRED', 'PENDING', 'NOT APPROVED') then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: explicit Owner approval reference is missing.';
  end if;
end
$release_gate$;

create table if not exists public.marketing_leads (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 120),
  phone text not null check (length(btrim(phone)) between 8 and 20),
  email text,
  source text not null check (source in ('Vercel_Main','Vercel_Booking','Instagram_DM','Local_Scraper','WhatsApp_Inbound','App','Referral','Walk_In','Campaign','Imported')),
  source_reference text,
  landing_page text,
  interested_service text,
  vehicle_type text,
  vehicle_number text,
  status text not null default 'New' check (status in ('New','AI_Explained','Interested','Booked','Converted','Review_Requested','Not_Interested','Invalid','Do_Not_Contact')),
  ai_summary text,
  whatsapp_opt_in boolean not null default false,
  whatsapp_opt_in_at timestamptz,
  whatsapp_opt_in_source text,
  whatsapp_opt_out_at timestamptz,
  instagram_opt_in boolean not null default false,
  sms_opt_in boolean not null default false,
  email_opt_in boolean not null default false,
  consent_policy_version text,
  customer_id text,
  assigned_to uuid references auth.users(id) on delete set null,
  last_contacted_at timestamptz,
  next_followup_at timestamptz,
  converted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint marketing_leads_whatsapp_opt_out_consistency check (whatsapp_opt_out_at is null or whatsapp_opt_in = false)
);

create unique index if not exists marketing_leads_workspace_phone_uq
  on public.marketing_leads(workspace_id, phone);
create index if not exists marketing_leads_workspace_created_idx
  on public.marketing_leads(workspace_id, created_at desc);
create index if not exists marketing_leads_workspace_status_idx
  on public.marketing_leads(workspace_id, status, created_at desc);
create index if not exists marketing_leads_workspace_source_idx
  on public.marketing_leads(workspace_id, source, created_at desc);
create index if not exists marketing_leads_due_followup_idx
  on public.marketing_leads(workspace_id, next_followup_at)
  where next_followup_at is not null and whatsapp_opt_in = true and whatsapp_opt_out_at is null;

create table if not exists public.agent_activity_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete cascade,
  run_id uuid,
  agent_name text not null default 'Prime Auto Care Local Agent',
  actor_type text not null default 'system' check (actor_type in ('system','local_agent','owner','staff')),
  action_type text not null check (action_type in ('AD_REACHED','AI_EXPLAINED','LEAD_INTERESTED','FOLLOWUP_SENT','REVIEW_SENT','IG_POSTED','WHATSAPP_OPT_OUT','LEAD_CREATED','CAMPAIGN_DRAFTED','OWNER_APPROVED','JOB_FAILED','RUNNER_HEARTBEAT')),
  status text not null default 'succeeded' check (status in ('queued','started','succeeded','failed','skipped','awaiting_approval')),
  lead_id uuid references public.marketing_leads(id) on delete set null,
  communication_job_id uuid references public.pac_communication_jobs(id) on delete set null,
  description text not null check (length(btrim(description)) between 1 and 1000),
  details jsonb not null default '{}'::jsonb,
  error_code text,
  error_message text,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists agent_activity_logs_workspace_created_idx
  on public.agent_activity_logs(workspace_id, created_at desc);
create index if not exists agent_activity_logs_workspace_action_idx
  on public.agent_activity_logs(workspace_id, action_type, created_at desc);
create index if not exists agent_activity_logs_lead_idx
  on public.agent_activity_logs(workspace_id, lead_id, created_at desc);

alter table public.marketing_leads enable row level security;
alter table public.agent_activity_logs enable row level security;

revoke all on public.marketing_leads from anon;
revoke all on public.agent_activity_logs from anon;
revoke all on public.marketing_leads from authenticated;
revoke all on public.agent_activity_logs from authenticated;
grant select, update on public.marketing_leads to authenticated;
grant select on public.agent_activity_logs to authenticated;
grant all on public.marketing_leads to service_role;
grant all on public.agent_activity_logs to service_role;

drop policy if exists marketing_leads_owner_read on public.marketing_leads;
create policy marketing_leads_owner_read on public.marketing_leads
for select to authenticated
using (
  exists (
    select 1 from public.washdesk_workspaces w
    where w.id = marketing_leads.workspace_id
      and w.owner_auth_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id = marketing_leads.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
);

drop policy if exists marketing_leads_owner_update on public.marketing_leads;
create policy marketing_leads_owner_update on public.marketing_leads
for update to authenticated
using (
  exists (
    select 1 from public.washdesk_workspaces w
    where w.id = marketing_leads.workspace_id
      and w.owner_auth_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id = marketing_leads.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
)
with check (
  exists (
    select 1 from public.washdesk_workspaces w
    where w.id = marketing_leads.workspace_id
      and w.owner_auth_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id = marketing_leads.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
);

drop policy if exists agent_activity_logs_owner_read on public.agent_activity_logs;
create policy agent_activity_logs_owner_read on public.agent_activity_logs
for select to authenticated
using (
  exists (
    select 1 from public.washdesk_workspaces w
    where w.id = agent_activity_logs.workspace_id
      and w.owner_auth_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id = agent_activity_logs.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
);

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='marketing_leads') then
      alter publication supabase_realtime add table public.marketing_leads;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='agent_activity_logs') then
      alter publication supabase_realtime add table public.agent_activity_logs;
    end if;
  end if;
end $$;

commit;
