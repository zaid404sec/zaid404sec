-- PRIME AUTO CARE - AI MARKETING & CRM SCHEMA (APPROVAL-GATED DRAFT)
--
-- This file preserves the owner-authored table names and required fields.
-- SECURITY DECISION REQUIRED BEFORE EXECUTION:
-- The supplied directive requests unrestricted anon/authenticated website
-- inserts and broad application/n8n read-write access. The Master Brief
-- explicitly prohibits public unrestricted access and requires Owner approval
-- for a least-privilege alternative.
--
-- Approved-safe design proposed here:
--   * Public websites -> authenticated/validated server-side Edge Function.
--   * Edge Function / local automation -> service-role secret stored server-side.
--   * APK/EXE -> authenticated Owner-only RLS for the correct workspace.
--   * Agent logs -> Owner reads/inserts; logs are immutable from clients.
--   * No anon SELECT, INSERT, UPDATE or DELETE policies.
--   * WhatsApp marketing opt-in defaults false; automation must check consent.
--
-- DO NOT replace the approval marker until the Owner explicitly approves this
-- exact access model. No SQL is executed by repository CI.

begin;

-- Hard release gate: verify backup, isolated restore, staging schema
-- validation and explicit Owner approval of the exact least-privilege model
-- before any AI CRM DDL runs. Values are session-scoped; never commit hashes.
do $release_gate$
declare
  v_backup_sha text := current_setting('app.pac_verified_backup_sha256', true);
  v_staging_sha text := current_setting('app.pac_staging_validation_sha256', true);
  v_restore_verified text := current_setting('app.pac_backup_restore_verified', true);
  v_owner_approval text := current_setting('app.pac_owner_approval_reference', true);
begin
  if coalesce(v_backup_sha, '') !~ '^[A-Fa-f0-9]{64}

create table if not exists public.marketing_leads (
  id uuid primary key default gen_random_uuid(),
  -- Tenant scope is additive to the exact owner-requested fields.
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete restrict,
  name text not null,
  phone text not null,
  email text,
  source text,
  status text not null default 'New'
    check (status in ('New','AI_Explained','Interested','Booked','Review_Requested')),
  ai_summary text,
  last_contacted_at timestamptz,
  next_followup_at timestamptz,
  created_at timestamptz not null default now(),
  -- WhatsApp automation must remain disabled until a real opt-in is captured.
  whatsapp_opt_in boolean not null default false,
  whatsapp_opt_in_at timestamptz,
  whatsapp_opt_in_source text,
  whatsapp_opt_out_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.agent_activity_logs (
  id uuid primary key default gen_random_uuid(),
  -- Tenant scope prevents one workspace from reading another workspace's logs.
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete restrict,
  action_type text not null
    check (action_type in ('AD_REACHED','AI_EXPLAINED','LEAD_INTERESTED','FOLLOWUP_SENT','REVIEW_SENT','IG_POSTED','WHATSAPP_OPT_OUT','LEAD_BOOKED','REVIEW_REQUESTED','LEAD_BOOKED','REVIEW_REQUESTED')),
  lead_id uuid references public.marketing_leads(id) on delete set null,
  description text not null,
  created_at timestamptz not null default now()
);

create index if not exists marketing_leads_workspace_status_created_idx
  on public.marketing_leads(workspace_id,status,created_at desc);
create index if not exists marketing_leads_workspace_followup_idx
  on public.marketing_leads(workspace_id,next_followup_at)
  where next_followup_at is not null;
-- Each workspace has one canonical lead per normalized phone. Repeat
-- enquiries update that lead and append a separate activity event; they do
-- not create duplicate customer rows. Stop for manual review if a previously
-- created draft contains duplicate phone rows rather than deleting records.
do $lead_phone_guard$
begin
  if exists (
    select 1 from public.marketing_leads
    group by workspace_id,phone
    having count(*) > 1
  ) then
    raise exception 'STOP: duplicate phone records exist in marketing_leads. Reconcile them without deleting customer history before creating the unique index.';
  end if;
end
$lead_phone_guard$;

create unique index if not exists marketing_leads_workspace_phone_unique_idx
  on public.marketing_leads(workspace_id,phone);
create index if not exists agent_activity_logs_workspace_created_idx
  on public.agent_activity_logs(workspace_id,created_at desc);
create index if not exists agent_activity_logs_workspace_action_created_idx
  on public.agent_activity_logs(workspace_id,action_type,created_at desc);

alter table public.marketing_leads enable row level security;
alter table public.agent_activity_logs enable row level security;
alter table public.marketing_leads force row level security;
alter table public.agent_activity_logs force row level security;

-- Never create public/anon insert or read policies for these tables.
revoke all on table public.marketing_leads from anon;
revoke all on table public.agent_activity_logs from anon;
grant select,insert,update,delete on table public.marketing_leads to authenticated;
grant select,insert on table public.agent_activity_logs to authenticated;
grant all on table public.marketing_leads to service_role;
grant all on table public.agent_activity_logs to service_role;

drop policy if exists marketing_leads_owner_all on public.marketing_leads;
create policy marketing_leads_owner_all
on public.marketing_leads
for all
to authenticated
using (
  exists (
    select 1
    from public.washdesk_workspace_members m
    where m.workspace_id = marketing_leads.workspace_id
      and m.auth_user_id = auth.uid()
      and m.role = 'owner'
  )
)
with check (
  exists (
    select 1
    from public.washdesk_workspace_members m
    where m.workspace_id = marketing_leads.workspace_id
      and m.auth_user_id = auth.uid()
      and m.role = 'owner'
  )
);

drop policy if exists agent_activity_logs_owner_read on public.agent_activity_logs;
create policy agent_activity_logs_owner_read
on public.agent_activity_logs
for select
to authenticated
using (
  exists (
    select 1
    from public.washdesk_workspace_members m
    where m.workspace_id = agent_activity_logs.workspace_id
      and m.auth_user_id = auth.uid()
      and m.role = 'owner'
  )
);

drop policy if exists agent_activity_logs_owner_insert on public.agent_activity_logs;
create policy agent_activity_logs_owner_insert
on public.agent_activity_logs
for insert
to authenticated
with check (
  exists (
    select 1
    from public.washdesk_workspace_members m
    where m.workspace_id = agent_activity_logs.workspace_id
      and m.auth_user_id = auth.uid()
      and m.role = 'owner'
  )
);

-- Logs are append-only to authenticated clients. Server-side service-role
-- automation can insert events, but the application cannot rewrite history.
alter table public.marketing_leads replica identity full;
alter table public.agent_activity_logs replica identity full;

-- Owner-only CRM opt-out action exposed to the authenticated app.
-- This is not a service-role client operation. The function re-checks the Owner
-- membership in its own transaction and writes the opt-out audit row atomically.
create or replace function public.washdesk_owner_opt_out_whatsapp(
  p_workspace_id uuid,
  p_phone text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $opt_out$
declare
  v_owner uuid := auth.uid();
  v_phone text := regexp_replace(coalesce(p_phone,''), '[^0-9]', '', 'g');
  v_lead_id uuid;
  v_now timestamptz := now();
begin
  if v_owner is null then
    raise exception 'OWNER_ACCESS_REQUIRED';
  end if;
  if not exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id = p_workspace_id
      and m.auth_user_id = v_owner
      and m.role = 'owner'
  ) then
    raise exception 'OWNER_ACCESS_REQUIRED';
  end if;
  if left(v_phone,2)='00' then
    v_phone := substr(v_phone,3);
  end if;
  if length(v_phone)=10 and left(v_phone,1) between '6' and '9' then
    v_phone := '91'||v_phone;
  elsif length(v_phone)=11 and left(v_phone,1)='0' then
    v_phone := '91'||substr(v_phone,2);
  end if;
  if length(v_phone)<8 or length(v_phone)>15 then
    raise exception 'INVALID_PHONE';
  end if;

  update public.marketing_leads l
  set whatsapp_opt_in=false,
      whatsapp_opt_out_at=coalesce(l.whatsapp_opt_out_at,v_now),
      next_followup_at=null,
      updated_at=v_now
  where l.workspace_id=p_workspace_id
    and regexp_replace(coalesce(l.phone,''), '[^0-9]', '', 'g')=v_phone
  returning l.id into v_lead_id;

  if v_lead_id is null then
    return jsonb_build_object('opted_out',false,'lead_found',false);
  end if;

  insert into public.agent_activity_logs(workspace_id,action_type,lead_id,description)
  values(p_workspace_id,'WHATSAPP_OPT_OUT',v_lead_id,'Owner recorded WhatsApp marketing opt-out for this lead (actor '||v_owner::text||').');

  return jsonb_build_object('opted_out',true,'lead_found',true,'lead_id',v_lead_id);
end
$opt_out$;

revoke all on function public.washdesk_owner_opt_out_whatsapp(uuid,text) from public, anon;
grant execute on function public.washdesk_owner_opt_out_whatsapp(uuid,text) to authenticated;

-- Owner-only lead status change + activity audit in one transaction.
-- Request Review records the request state; it does not send a message.
create or replace function public.washdesk_owner_update_crm_lead_status(
  p_workspace_id uuid,
  p_lead_id uuid,
  p_status text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $lead_status$
declare
  v_owner uuid := auth.uid();
  v_action text;
  v_now timestamptz := now();
  v_lead_id uuid;
begin
  if v_owner is null or not exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id=p_workspace_id
      and m.auth_user_id=v_owner
      and m.role='owner'
  ) then
    raise exception 'OWNER_ACCESS_REQUIRED';
  end if;
  if p_status not in ('Booked','Review_Requested') then
    raise exception 'INVALID_CRM_LEAD_STATUS';
  end if;
  v_action := case p_status
    when 'Booked' then 'LEAD_BOOKED'
    when 'Review_Requested' then 'REVIEW_REQUESTED'
  end;

  update public.marketing_leads l
  set status=p_status, updated_at=v_now
  where l.id=p_lead_id and l.workspace_id=p_workspace_id
  returning l.id into v_lead_id;

  if v_lead_id is null then
    return jsonb_build_object('updated',false,'lead_found',false);
  end if;

  insert into public.agent_activity_logs(workspace_id,action_type,lead_id,description)
  values (
    p_workspace_id,
    v_action,
    v_lead_id,
    case p_status
      when 'Booked' then 'Owner marked this CRM lead as Booked (actor '||v_owner::text||').'
      else 'Owner marked a review request for this CRM lead; no customer message was sent (actor '||v_owner::text||').'
    end
  );

  return jsonb_build_object('updated',true,'lead_found',true,'lead_id',v_lead_id,'status',p_status,'action_type',v_action);
end
$lead_status$;

revoke all on function public.washdesk_owner_update_crm_lead_status(uuid,uuid,text) from public, anon;
grant execute on function public.washdesk_owner_update_crm_lead_status(uuid,uuid,text) to authenticated;

do $realtime$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'marketing_leads'
  ) then
    alter publication supabase_realtime add table public.marketing_leads;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'agent_activity_logs'
  ) then
    alter publication supabase_realtime add table public.agent_activity_logs;
  end if;
end
$realtime$;

commit;
 then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: verified Owner Cloud Backup SHA-256 is missing or invalid.';
  end if;
  if coalesce(v_staging_sha, '') !~ '^[A-Fa-f0-9]{64}

create table if not exists public.marketing_leads (
  id uuid primary key default gen_random_uuid(),
  -- Tenant scope is additive to the exact owner-requested fields.
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete restrict,
  name text not null,
  phone text not null,
  email text,
  source text,
  status text not null default 'New'
    check (status in ('New','AI_Explained','Interested','Booked','Review_Requested')),
  ai_summary text,
  last_contacted_at timestamptz,
  next_followup_at timestamptz,
  created_at timestamptz not null default now(),
  -- WhatsApp automation must remain disabled until a real opt-in is captured.
  whatsapp_opt_in boolean not null default false,
  whatsapp_opt_in_at timestamptz,
  whatsapp_opt_in_source text,
  whatsapp_opt_out_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.agent_activity_logs (
  id uuid primary key default gen_random_uuid(),
  -- Tenant scope prevents one workspace from reading another workspace's logs.
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete restrict,
  action_type text not null
    check (action_type in ('AD_REACHED','AI_EXPLAINED','LEAD_INTERESTED','FOLLOWUP_SENT','REVIEW_SENT','IG_POSTED','WHATSAPP_OPT_OUT','LEAD_BOOKED','REVIEW_REQUESTED')),
  lead_id uuid references public.marketing_leads(id) on delete set null,
  description text not null,
  created_at timestamptz not null default now()
);

create index if not exists marketing_leads_workspace_status_created_idx
  on public.marketing_leads(workspace_id,status,created_at desc);
create index if not exists marketing_leads_workspace_followup_idx
  on public.marketing_leads(workspace_id,next_followup_at)
  where next_followup_at is not null;
-- Each workspace has one canonical lead per normalized phone. Repeat
-- enquiries update that lead and append a separate activity event; they do
-- not create duplicate customer rows. Stop for manual review if a previously
-- created draft contains duplicate phone rows rather than deleting records.
do $lead_phone_guard$
begin
  if exists (
    select 1 from public.marketing_leads
    group by workspace_id,phone
    having count(*) > 1
  ) then
    raise exception 'STOP: duplicate phone records exist in marketing_leads. Reconcile them without deleting customer history before creating the unique index.';
  end if;
end
$lead_phone_guard$;

create unique index if not exists marketing_leads_workspace_phone_unique_idx
  on public.marketing_leads(workspace_id,phone);
create index if not exists agent_activity_logs_workspace_created_idx
  on public.agent_activity_logs(workspace_id,created_at desc);
create index if not exists agent_activity_logs_workspace_action_created_idx
  on public.agent_activity_logs(workspace_id,action_type,created_at desc);

alter table public.marketing_leads enable row level security;
alter table public.agent_activity_logs enable row level security;
alter table public.marketing_leads force row level security;
alter table public.agent_activity_logs force row level security;

-- Never create public/anon insert or read policies for these tables.
revoke all on table public.marketing_leads from anon;
revoke all on table public.agent_activity_logs from anon;
grant select,insert,update,delete on table public.marketing_leads to authenticated;
grant select,insert on table public.agent_activity_logs to authenticated;
grant all on table public.marketing_leads to service_role;
grant all on table public.agent_activity_logs to service_role;

drop policy if exists marketing_leads_owner_all on public.marketing_leads;
create policy marketing_leads_owner_all
on public.marketing_leads
for all
to authenticated
using (
  exists (
    select 1
    from public.washdesk_workspace_members m
    where m.workspace_id = marketing_leads.workspace_id
      and m.auth_user_id = auth.uid()
      and m.role = 'owner'
  )
)
with check (
  exists (
    select 1
    from public.washdesk_workspace_members m
    where m.workspace_id = marketing_leads.workspace_id
      and m.auth_user_id = auth.uid()
      and m.role = 'owner'
  )
);

drop policy if exists agent_activity_logs_owner_read on public.agent_activity_logs;
create policy agent_activity_logs_owner_read
on public.agent_activity_logs
for select
to authenticated
using (
  exists (
    select 1
    from public.washdesk_workspace_members m
    where m.workspace_id = agent_activity_logs.workspace_id
      and m.auth_user_id = auth.uid()
      and m.role = 'owner'
  )
);

drop policy if exists agent_activity_logs_owner_insert on public.agent_activity_logs;
create policy agent_activity_logs_owner_insert
on public.agent_activity_logs
for insert
to authenticated
with check (
  exists (
    select 1
    from public.washdesk_workspace_members m
    where m.workspace_id = agent_activity_logs.workspace_id
      and m.auth_user_id = auth.uid()
      and m.role = 'owner'
  )
);

-- Logs are append-only to authenticated clients. Server-side service-role
-- automation can insert events, but the application cannot rewrite history.
alter table public.marketing_leads replica identity full;
alter table public.agent_activity_logs replica identity full;

do $realtime$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'marketing_leads'
  ) then
    alter publication supabase_realtime add table public.marketing_leads;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'agent_activity_logs'
  ) then
    alter publication supabase_realtime add table public.agent_activity_logs;
  end if;
end
$realtime$;

commit;
 then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: isolated staging validation SHA-256 is missing or invalid.';
  end if;
  if upper(coalesce(v_restore_verified, '')) <> 'YES' then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: isolated backup restore rehearsal is not verified.';
  end if;
  if upper(coalesce(current_setting('app.pac_owner_approved_secure_lead_model', true), '')) <> 'APPROVED' then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: Owner has not approved the exact least-privilege AI CRM access model.';
  end if;
  if length(btrim(coalesce(v_owner_approval, ''))) < 8
     or upper(btrim(v_owner_approval)) in ('REQUIRED', 'PENDING', 'NOT APPROVED') then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: explicit Owner approval reference is missing.';
  end if;
end
$release_gate$;

create table if not exists public.marketing_leads (
  id uuid primary key default gen_random_uuid(),
  -- Tenant scope is additive to the exact owner-requested fields.
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete restrict,
  name text not null,
  phone text not null,
  email text,
  source text,
  status text not null default 'New'
    check (status in ('New','AI_Explained','Interested','Booked','Review_Requested')),
  ai_summary text,
  last_contacted_at timestamptz,
  next_followup_at timestamptz,
  created_at timestamptz not null default now(),
  -- WhatsApp automation must remain disabled until a real opt-in is captured.
  whatsapp_opt_in boolean not null default false,
  whatsapp_opt_in_at timestamptz,
  whatsapp_opt_in_source text,
  whatsapp_opt_out_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.agent_activity_logs (
  id uuid primary key default gen_random_uuid(),
  -- Tenant scope prevents one workspace from reading another workspace's logs.
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete restrict,
  action_type text not null
    check (action_type in ('AD_REACHED','AI_EXPLAINED','LEAD_INTERESTED','FOLLOWUP_SENT','REVIEW_SENT','IG_POSTED','WHATSAPP_OPT_OUT','LEAD_BOOKED','REVIEW_REQUESTED')),
  lead_id uuid references public.marketing_leads(id) on delete set null,
  description text not null,
  created_at timestamptz not null default now()
);

create index if not exists marketing_leads_workspace_status_created_idx
  on public.marketing_leads(workspace_id,status,created_at desc);
create index if not exists marketing_leads_workspace_followup_idx
  on public.marketing_leads(workspace_id,next_followup_at)
  where next_followup_at is not null;
-- Each workspace has one canonical lead per normalized phone. Repeat
-- enquiries update that lead and append a separate activity event; they do
-- not create duplicate customer rows. Stop for manual review if a previously
-- created draft contains duplicate phone rows rather than deleting records.
do $lead_phone_guard$
begin
  if exists (
    select 1 from public.marketing_leads
    group by workspace_id,phone
    having count(*) > 1
  ) then
    raise exception 'STOP: duplicate phone records exist in marketing_leads. Reconcile them without deleting customer history before creating the unique index.';
  end if;
end
$lead_phone_guard$;

create unique index if not exists marketing_leads_workspace_phone_unique_idx
  on public.marketing_leads(workspace_id,phone);
create index if not exists agent_activity_logs_workspace_created_idx
  on public.agent_activity_logs(workspace_id,created_at desc);
create index if not exists agent_activity_logs_workspace_action_created_idx
  on public.agent_activity_logs(workspace_id,action_type,created_at desc);

alter table public.marketing_leads enable row level security;
alter table public.agent_activity_logs enable row level security;
alter table public.marketing_leads force row level security;
alter table public.agent_activity_logs force row level security;

-- Never create public/anon insert or read policies for these tables.
revoke all on table public.marketing_leads from anon;
revoke all on table public.agent_activity_logs from anon;
grant select,insert,update,delete on table public.marketing_leads to authenticated;
grant select,insert on table public.agent_activity_logs to authenticated;
grant all on table public.marketing_leads to service_role;
grant all on table public.agent_activity_logs to service_role;

drop policy if exists marketing_leads_owner_all on public.marketing_leads;
create policy marketing_leads_owner_all
on public.marketing_leads
for all
to authenticated
using (
  exists (
    select 1
    from public.washdesk_workspace_members m
    where m.workspace_id = marketing_leads.workspace_id
      and m.auth_user_id = auth.uid()
      and m.role = 'owner'
  )
)
with check (
  exists (
    select 1
    from public.washdesk_workspace_members m
    where m.workspace_id = marketing_leads.workspace_id
      and m.auth_user_id = auth.uid()
      and m.role = 'owner'
  )
);

drop policy if exists agent_activity_logs_owner_read on public.agent_activity_logs;
create policy agent_activity_logs_owner_read
on public.agent_activity_logs
for select
to authenticated
using (
  exists (
    select 1
    from public.washdesk_workspace_members m
    where m.workspace_id = agent_activity_logs.workspace_id
      and m.auth_user_id = auth.uid()
      and m.role = 'owner'
  )
);

drop policy if exists agent_activity_logs_owner_insert on public.agent_activity_logs;
create policy agent_activity_logs_owner_insert
on public.agent_activity_logs
for insert
to authenticated
with check (
  exists (
    select 1
    from public.washdesk_workspace_members m
    where m.workspace_id = agent_activity_logs.workspace_id
      and m.auth_user_id = auth.uid()
      and m.role = 'owner'
  )
);

-- Logs are append-only to authenticated clients. Server-side service-role
-- automation can insert events, but the application cannot rewrite history.
alter table public.marketing_leads replica identity full;
alter table public.agent_activity_logs replica identity full;

do $realtime$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'marketing_leads'
  ) then
    alter publication supabase_realtime add table public.marketing_leads;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'agent_activity_logs'
  ) then
    alter publication supabase_realtime add table public.agent_activity_logs;
  end if;
end
$realtime$;

commit;
