-- PRIME AUTO CARE — AI MARKETING CRM AND LOCAL RUNNER
-- Additive migration. Preserves all existing customer, invoice, booking and payment data.
-- Apply only after verified backup, isolated RLS/function tests, restore rehearsal and Owner approval.
begin;

-- Fail-closed release gate. Never remove or bypass these evidence requirements.
do $release_gate$
declare
  v_backup_sha text := current_setting('app.pac_verified_backup_sha256', true);
  v_staging_sha text := current_setting('app.pac_staging_validation_sha256', true);
  v_restore_verified text := current_setting('app.pac_restore_rehearsal_verified', true);
  v_secure_model text := current_setting('app.pac_owner_approved_secure_lead_model', true);
  v_owner_approval text := current_setting('app.pac_owner_approval_reference', true);
begin
  if coalesce(v_backup_sha, '') !~ '^[A-Fa-f0-9]{64}$' then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: verified Owner Cloud Backup SHA-256 is missing or invalid.';
  end if;
  if coalesce(v_staging_sha, '') !~ '^[A-Fa-f0-9]{64}$' then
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
end;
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
  ai_draft_text text,
  ai_draft_status text not null default 'none' check (ai_draft_status in ('none','awaiting_approval','approved','rejected')),
  ai_draft_version integer not null default 0 check (ai_draft_version >= 0),
  ai_draft_created_at timestamptz,
  ai_draft_reviewed_at timestamptz,
  ai_draft_reviewed_by uuid references auth.users(id) on delete set null,
  ai_draft_review_note text,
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
  constraint marketing_leads_whatsapp_opt_out_consistency
    check (whatsapp_opt_out_at is null or whatsapp_opt_in = false)
);

alter table public.marketing_leads add column if not exists ai_draft_text text;
alter table public.marketing_leads add column if not exists ai_draft_status text not null default 'none';
alter table public.marketing_leads add column if not exists ai_draft_version integer not null default 0;
alter table public.marketing_leads add column if not exists ai_draft_created_at timestamptz;
alter table public.marketing_leads add column if not exists ai_draft_reviewed_at timestamptz;
alter table public.marketing_leads add column if not exists ai_draft_reviewed_by uuid references auth.users(id) on delete set null;
alter table public.marketing_leads add column if not exists ai_draft_review_note text;

-- A workspace/phone pair is the canonical deduplication key for website enquiries.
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
create index if not exists marketing_leads_draft_queue_idx
  on public.marketing_leads(workspace_id, ai_draft_created_at desc)
  where ai_draft_status = 'awaiting_approval';

create table if not exists public.marketing_campaigns (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 180),
  channel text not null check (channel in (
    'instagram_feed','instagram_reel','instagram_story','facebook',
    'google_business_profile','website','owner_summary','research'
  )),
  objective text not null default '',
  target_audience text not null default '',
  draft_content text not null check (length(btrim(draft_content)) between 1 and 12000),
  media_references jsonb not null default '[]'::jsonb check (jsonb_typeof(media_references)='array'),
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata)='object'),
  content_hash text not null check (content_hash ~ '^[a-f0-9]{64}
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete cascade,
  run_id uuid,
  agent_name text not null default 'Prime Auto Care Local Agent',
  actor_type text not null default 'system' check (actor_type in ('system','local_agent','owner','staff')),
  action_type text not null check (action_type in (
    'AD_REACHED','AI_EXPLAINED','LEAD_INTERESTED','FOLLOWUP_SENT','REVIEW_SENT',
    'IG_POSTED','WHATSAPP_OPT_OUT','LEAD_CREATED','CAMPAIGN_DRAFTED',
    'OWNER_APPROVED','OWNER_REJECTED','JOB_FAILED','RUNNER_HEARTBEAT','LEAD_BOOKED','REVIEW_REQUESTED','CAMPAIGN_PUBLISHED'
  )),
  status text not null default 'succeeded' check (status in ('queued','started','succeeded','failed','skipped','awaiting_approval')),
  lead_id uuid references public.marketing_leads(id) on delete set null,
  communication_job_id uuid references public.pac_communication_jobs(id) on delete set null,
  campaign_id uuid references public.marketing_campaigns(id) on delete set null,
  description text not null check (length(btrim(description)) between 1 and 1000),
  details jsonb not null default '{}'::jsonb,
  error_code text,
  error_message text,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.agent_activity_logs
  add column if not exists campaign_id uuid references public.marketing_campaigns(id) on delete set null;
alter table public.agent_activity_logs
  drop constraint if exists agent_activity_logs_action_type_check;
alter table public.agent_activity_logs
  add constraint agent_activity_logs_action_type_check check (action_type in (
    'AD_REACHED','AI_EXPLAINED','LEAD_INTERESTED','FOLLOWUP_SENT','REVIEW_SENT',
    'IG_POSTED','WHATSAPP_OPT_OUT','LEAD_CREATED','CAMPAIGN_DRAFTED',
    'OWNER_APPROVED','OWNER_REJECTED','JOB_FAILED','RUNNER_HEARTBEAT',
    'LEAD_BOOKED','REVIEW_REQUESTED','CAMPAIGN_PUBLISHED'
  ));
create index if not exists agent_activity_logs_workspace_created_idx
  on public.agent_activity_logs(workspace_id, created_at desc);
create index if not exists agent_activity_logs_workspace_action_idx
  on public.agent_activity_logs(workspace_id, action_type, created_at desc);
create index if not exists agent_activity_logs_lead_idx
  on public.agent_activity_logs(workspace_id, lead_id, created_at desc);
create index if not exists agent_activity_logs_campaign_idx
  on public.agent_activity_logs(workspace_id, campaign_id, created_at desc);
create unique index if not exists agent_activity_draft_version_uq
  on public.agent_activity_logs(workspace_id, lead_id, action_type, (details->>'draft_version'))
  where action_type = 'CAMPAIGN_DRAFTED' and lead_id is not null and details ? 'draft_version';

-- Only a SHA-256 token hash is stored in Supabase. Plaintext is shown once by the Owner pairing function.
create table if not exists public.pac_local_runner_pairs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete restrict,
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  device_label text not null check (length(btrim(device_label)) between 1 and 120),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  last_seen_at timestamptz,
  revoked_at timestamptz,
  revoked_by uuid references auth.users(id) on delete set null
);
create index if not exists pac_local_runner_pairs_active_idx
  on public.pac_local_runner_pairs(workspace_id, expires_at desc)
  where revoked_at is null;

alter table public.marketing_leads enable row level security;
alter table public.agent_activity_logs enable row level security;
alter table public.marketing_campaigns enable row level security;
alter table public.pac_local_runner_pairs enable row level security;

revoke all on table public.marketing_leads from public, anon;
revoke all on table public.agent_activity_logs from public, anon;
revoke all on table public.marketing_campaigns from public, anon;
revoke all on table public.pac_local_runner_pairs from public, anon, authenticated;
revoke all on table public.marketing_leads from authenticated;
revoke all on table public.agent_activity_logs from authenticated;
revoke all on table public.marketing_campaigns from authenticated;
grant select, update on table public.marketing_leads to authenticated;
grant select on table public.agent_activity_logs to authenticated;
grant select on table public.marketing_campaigns to authenticated;
grant all on table public.marketing_leads to service_role;
grant all on table public.agent_activity_logs to service_role;
grant all on table public.marketing_campaigns to service_role;
grant all on table public.pac_local_runner_pairs to service_role;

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

drop policy if exists marketing_campaigns_owner_read on public.marketing_campaigns;
create policy marketing_campaigns_owner_read on public.marketing_campaigns
for select to authenticated
using (
  exists (
    select 1 from public.washdesk_workspaces w
    where w.id = marketing_campaigns.workspace_id
      and w.owner_auth_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.washdesk_workspace_members m
    where m.workspace_id = marketing_campaigns.workspace_id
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

-- Owner-only status changes. The Edge Function remains the only writer for public lead capture.
create or replace function public.washdesk_owner_update_crm_lead_status(
  p_workspace_id uuid,
  p_lead_id uuid,
  p_status text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_rows integer := 0;
  v_action text;
begin
  if v_actor is null or p_status not in ('Booked','Review_Requested') then
    raise exception 'Only the signed-in Workspace Owner may update this CRM status.';
  end if;
  if not exists (
    select 1 from public.washdesk_workspaces w
    where w.id = p_workspace_id
      and (w.owner_auth_user_id = v_actor or exists (
        select 1 from public.washdesk_workspace_members m
        where m.workspace_id = w.id and m.auth_user_id = v_actor and m.role = 'owner'
      ))
  ) then
    raise exception 'Workspace Owner access is required.';
  end if;
  update public.marketing_leads
    set status = p_status, updated_at = now()
    where workspace_id = p_workspace_id and id = p_lead_id;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    return jsonb_build_object('updated',false,'lead_found',false,'status',p_status);
  end if;
  v_action := case when p_status = 'Booked' then 'LEAD_BOOKED' else 'REVIEW_REQUESTED' end;
  insert into public.agent_activity_logs(
    workspace_id, action_type, actor_type, status, lead_id, description, details, finished_at
  ) values (
    p_workspace_id, v_action, 'owner', 'succeeded', p_lead_id,
    case when p_status = 'Booked' then 'Owner marked the lead as booked.' else 'Owner recorded a review request; no message was sent.' end,
    jsonb_build_object('new_status',p_status), now()
  );
  return jsonb_build_object('updated',true,'lead_found',true,'status',p_status);
end;
$function$;

create or replace function public.washdesk_owner_opt_out_whatsapp(
  p_workspace_id uuid,
  p_phone text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_lead_id uuid;
begin
  if v_actor is null or length(btrim(coalesce(p_phone,''))) < 8 then
    raise exception 'A valid Owner session and customer phone are required.';
  end if;
  if not exists (
    select 1 from public.washdesk_workspaces w
    where w.id = p_workspace_id
      and (w.owner_auth_user_id = v_actor or exists (
        select 1 from public.washdesk_workspace_members m
        where m.workspace_id = w.id and m.auth_user_id = v_actor and m.role = 'owner'
      ))
  ) then
    raise exception 'Workspace Owner access is required.';
  end if;
  update public.marketing_leads
    set whatsapp_opt_in = false,
        whatsapp_opt_out_at = now(),
        next_followup_at = null,
        updated_at = now()
    where workspace_id = p_workspace_id and phone = p_phone
    returning id into v_lead_id;
  if v_lead_id is null then
    return jsonb_build_object('opted_out',false,'lead_found',false);
  end if;
  insert into public.agent_activity_logs(
    workspace_id, action_type, actor_type, status, lead_id, description, details, finished_at
  ) values (
    p_workspace_id, 'WHATSAPP_OPT_OUT', 'owner', 'succeeded', v_lead_id,
    'Owner recorded the customer WhatsApp opt-out.',
    jsonb_build_object('source','Owner CRM'), now()
  );
  return jsonb_build_object('opted_out',true,'lead_found',true,'lead_id',v_lead_id);
end;
$function$;

create or replace function public.washdesk_owner_review_crm_draft(
  p_workspace_id uuid,
  p_lead_id uuid,
  p_decision text,
  p_note text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_rows integer := 0;
  v_action text;
begin
  if v_actor is null or p_decision is null or p_decision not in ('approved','rejected') then
    raise exception 'A signed-in Workspace Owner and an approved/rejected decision are required.';
  end if;
  if not exists (
    select 1 from public.washdesk_workspaces w
    where w.id = p_workspace_id
      and (w.owner_auth_user_id = v_actor or exists (
        select 1 from public.washdesk_workspace_members m
        where m.workspace_id = w.id and m.auth_user_id = v_actor and m.role = 'owner'
      ))
  ) then
    raise exception 'Workspace Owner access is required.';
  end if;
  update public.marketing_leads
    set ai_draft_status = p_decision,
        ai_draft_reviewed_at = now(),
        ai_draft_reviewed_by = v_actor,
        ai_draft_review_note = nullif(left(btrim(coalesce(p_note,'')),500),''),
        updated_at = now()
    where workspace_id = p_workspace_id
      and id = p_lead_id
      and ai_draft_status = 'awaiting_approval'
      and nullif(btrim(coalesce(ai_draft_text,'')),'') is not null;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    return jsonb_build_object('updated',false,'lead_found',exists(select 1 from public.marketing_leads where workspace_id=p_workspace_id and id=p_lead_id),'decision',p_decision);
  end if;
  v_action := case when p_decision = 'approved' then 'OWNER_APPROVED' else 'OWNER_REJECTED' end;
  insert into public.agent_activity_logs(
    workspace_id, action_type, actor_type, status, lead_id, description, details, finished_at
  ) values (
    p_workspace_id, v_action, 'owner', 'succeeded', p_lead_id,
    case when p_decision = 'approved'
      then 'Owner approved the AI response draft. No message was sent.'
      else 'Owner rejected the AI response draft. No message was sent.'
    end,
    jsonb_build_object('decision',p_decision,'note',nullif(left(btrim(coalesce(p_note,'')),500),'')), now()
  );
  return jsonb_build_object('updated',true,'decision',p_decision,'message_sent',false);
end;
$function$;

create or replace function public.washdesk_owner_review_marketing_campaign(
  p_workspace_id uuid,
  p_campaign_id uuid,
  p_decision text,
  p_expected_content_hash text,
  p_note text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_rows integer := 0;
  v_action text;
  v_hash text;
  v_channel text;
begin
  if v_actor is null or p_decision not in ('approved','rejected')
     or coalesce(p_expected_content_hash,'') !~ '^[a-f0-9]{64}
revoke all on function public.washdesk_owner_opt_out_whatsapp(uuid,text) from public, anon;
grant execute on function public.washdesk_owner_update_crm_lead_status(uuid,uuid,text) to authenticated;
grant execute on function public.washdesk_owner_opt_out_whatsapp(uuid,text) to authenticated;
revoke all on function public.washdesk_owner_review_crm_draft(uuid,uuid,text,text) from public, anon;
grant execute on function public.washdesk_owner_review_crm_draft(uuid,uuid,text,text) to authenticated;
revoke all on function public.washdesk_owner_review_marketing_campaign(uuid,uuid,text,text,text) from public, anon;
grant execute on function public.washdesk_owner_review_marketing_campaign(uuid,uuid,text,text,text) to authenticated;
revoke all on function public.washdesk_owner_mark_campaign_published(uuid,uuid,text,text) from public, anon;
grant execute on function public.washdesk_owner_mark_campaign_published(uuid,uuid,text,text) to authenticated;

do $realtime$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'marketing_leads'
    ) then
      alter publication supabase_realtime add table public.marketing_leads;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'agent_activity_logs'
    ) then
      alter publication supabase_realtime add table public.agent_activity_logs;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'marketing_campaigns'
    ) then
      alter publication supabase_realtime add table public.marketing_campaigns;
    end if;
  end if;
end;
$realtime$;

commit;
),
  status text not null default 'awaiting_owner_approval' check (status in (
    'draft','awaiting_owner_approval','approved','rejected','scheduled',
    'manual_publish_required','published','failed'
  )),
  requires_manual_publish boolean not null default true,
  created_by_agent text not null default 'Prime Auto Care Local Agent',
  created_by uuid references auth.users(id) on delete set null,
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  approved_content_hash text check (approved_content_hash is null or approved_content_hash ~ '^[a-f0-9]{64}
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete cascade,
  run_id uuid,
  agent_name text not null default 'Prime Auto Care Local Agent',
  actor_type text not null default 'system' check (actor_type in ('system','local_agent','owner','staff')),
  action_type text not null check (action_type in (
    'AD_REACHED','AI_EXPLAINED','LEAD_INTERESTED','FOLLOWUP_SENT','REVIEW_SENT',
    'IG_POSTED','WHATSAPP_OPT_OUT','LEAD_CREATED','CAMPAIGN_DRAFTED',
    'OWNER_APPROVED','OWNER_REJECTED','JOB_FAILED','RUNNER_HEARTBEAT','LEAD_BOOKED','REVIEW_REQUESTED'
  )),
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
create unique index if not exists agent_activity_draft_version_uq
  on public.agent_activity_logs(workspace_id, lead_id, action_type, (details->>'draft_version'))
  where action_type = 'CAMPAIGN_DRAFTED' and lead_id is not null and details ? 'draft_version';

-- Only a SHA-256 token hash is stored in Supabase. Plaintext is shown once by the Owner pairing function.
create table if not exists public.pac_local_runner_pairs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete restrict,
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  device_label text not null check (length(btrim(device_label)) between 1 and 120),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  last_seen_at timestamptz,
  revoked_at timestamptz,
  revoked_by uuid references auth.users(id) on delete set null
);
create index if not exists pac_local_runner_pairs_active_idx
  on public.pac_local_runner_pairs(workspace_id, expires_at desc)
  where revoked_at is null;

alter table public.marketing_leads enable row level security;
alter table public.agent_activity_logs enable row level security;
alter table public.pac_local_runner_pairs enable row level security;

revoke all on table public.marketing_leads from public, anon;
revoke all on table public.agent_activity_logs from public, anon;
revoke all on table public.pac_local_runner_pairs from public, anon, authenticated;
revoke all on table public.marketing_leads from authenticated;
revoke all on table public.agent_activity_logs from authenticated;
grant select, update on table public.marketing_leads to authenticated;
grant select on table public.agent_activity_logs to authenticated;
grant all on table public.marketing_leads to service_role;
grant all on table public.agent_activity_logs to service_role;
grant all on table public.pac_local_runner_pairs to service_role;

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

-- Owner-only status changes. The Edge Function remains the only writer for public lead capture.
create or replace function public.washdesk_owner_update_crm_lead_status(
  p_workspace_id uuid,
  p_lead_id uuid,
  p_status text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_rows integer := 0;
  v_action text;
begin
  if v_actor is null or p_status not in ('Booked','Review_Requested') then
    raise exception 'Only the signed-in Workspace Owner may update this CRM status.';
  end if;
  if not exists (
    select 1 from public.washdesk_workspaces w
    where w.id = p_workspace_id
      and (w.owner_auth_user_id = v_actor or exists (
        select 1 from public.washdesk_workspace_members m
        where m.workspace_id = w.id and m.auth_user_id = v_actor and m.role = 'owner'
      ))
  ) then
    raise exception 'Workspace Owner access is required.';
  end if;
  update public.marketing_leads
    set status = p_status, updated_at = now()
    where workspace_id = p_workspace_id and id = p_lead_id;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    return jsonb_build_object('updated',false,'lead_found',false,'status',p_status);
  end if;
  v_action := case when p_status = 'Booked' then 'LEAD_BOOKED' else 'REVIEW_REQUESTED' end;
  insert into public.agent_activity_logs(
    workspace_id, action_type, actor_type, status, lead_id, description, details, finished_at
  ) values (
    p_workspace_id, v_action, 'owner', 'succeeded', p_lead_id,
    case when p_status = 'Booked' then 'Owner marked the lead as booked.' else 'Owner recorded a review request; no message was sent.' end,
    jsonb_build_object('new_status',p_status), now()
  );
  return jsonb_build_object('updated',true,'lead_found',true,'status',p_status);
end;
$function$;

create or replace function public.washdesk_owner_opt_out_whatsapp(
  p_workspace_id uuid,
  p_phone text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_lead_id uuid;
begin
  if v_actor is null or length(btrim(coalesce(p_phone,''))) < 8 then
    raise exception 'A valid Owner session and customer phone are required.';
  end if;
  if not exists (
    select 1 from public.washdesk_workspaces w
    where w.id = p_workspace_id
      and (w.owner_auth_user_id = v_actor or exists (
        select 1 from public.washdesk_workspace_members m
        where m.workspace_id = w.id and m.auth_user_id = v_actor and m.role = 'owner'
      ))
  ) then
    raise exception 'Workspace Owner access is required.';
  end if;
  update public.marketing_leads
    set whatsapp_opt_in = false,
        whatsapp_opt_out_at = now(),
        next_followup_at = null,
        updated_at = now()
    where workspace_id = p_workspace_id and phone = p_phone
    returning id into v_lead_id;
  if v_lead_id is null then
    return jsonb_build_object('opted_out',false,'lead_found',false);
  end if;
  insert into public.agent_activity_logs(
    workspace_id, action_type, actor_type, status, lead_id, description, details, finished_at
  ) values (
    p_workspace_id, 'WHATSAPP_OPT_OUT', 'owner', 'succeeded', v_lead_id,
    'Owner recorded the customer WhatsApp opt-out.',
    jsonb_build_object('source','Owner CRM'), now()
  );
  return jsonb_build_object('opted_out',true,'lead_found',true,'lead_id',v_lead_id);
end;
$function$;

create or replace function public.washdesk_owner_review_crm_draft(
  p_workspace_id uuid,
  p_lead_id uuid,
  p_decision text,
  p_note text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_rows integer := 0;
  v_action text;
begin
  if v_actor is null or p_decision is null or p_decision not in ('approved','rejected') then
    raise exception 'A signed-in Workspace Owner and an approved/rejected decision are required.';
  end if;
  if not exists (
    select 1 from public.washdesk_workspaces w
    where w.id = p_workspace_id
      and (w.owner_auth_user_id = v_actor or exists (
        select 1 from public.washdesk_workspace_members m
        where m.workspace_id = w.id and m.auth_user_id = v_actor and m.role = 'owner'
      ))
  ) then
    raise exception 'Workspace Owner access is required.';
  end if;
  update public.marketing_leads
    set ai_draft_status = p_decision,
        ai_draft_reviewed_at = now(),
        ai_draft_reviewed_by = v_actor,
        ai_draft_review_note = nullif(left(btrim(coalesce(p_note,'')),500),''),
        updated_at = now()
    where workspace_id = p_workspace_id
      and id = p_lead_id
      and ai_draft_status = 'awaiting_approval'
      and nullif(btrim(coalesce(ai_draft_text,'')),'') is not null;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    return jsonb_build_object('updated',false,'lead_found',exists(select 1 from public.marketing_leads where workspace_id=p_workspace_id and id=p_lead_id),'decision',p_decision);
  end if;
  v_action := case when p_decision = 'approved' then 'OWNER_APPROVED' else 'OWNER_REJECTED' end;
  insert into public.agent_activity_logs(
    workspace_id, action_type, actor_type, status, lead_id, description, details, finished_at
  ) values (
    p_workspace_id, v_action, 'owner', 'succeeded', p_lead_id,
    case when p_decision = 'approved'
      then 'Owner approved the AI response draft. No message was sent.'
      else 'Owner rejected the AI response draft. No message was sent.'
    end,
    jsonb_build_object('decision',p_decision,'note',nullif(left(btrim(coalesce(p_note,'')),500),'')), now()
  );
  return jsonb_build_object('updated',true,'decision',p_decision,'message_sent',false);
end;
$function$;

revoke all on function public.washdesk_owner_update_crm_lead_status(uuid,uuid,text) from public, anon;
revoke all on function public.washdesk_owner_opt_out_whatsapp(uuid,text) from public, anon;
grant execute on function public.washdesk_owner_update_crm_lead_status(uuid,uuid,text) to authenticated;
grant execute on function public.washdesk_owner_opt_out_whatsapp(uuid,text) to authenticated;
revoke all on function public.washdesk_owner_review_crm_draft(uuid,uuid,text,text) from public, anon;
grant execute on function public.washdesk_owner_review_crm_draft(uuid,uuid,text,text) to authenticated;

do $realtime$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'marketing_leads'
    ) then
      alter publication supabase_realtime add table public.marketing_leads;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'agent_activity_logs'
    ) then
      alter publication supabase_realtime add table public.agent_activity_logs;
    end if;
  end if;
end;
$realtime$;

commit;
),
  owner_note text,
  scheduled_at timestamptz,
  published_at timestamptz,
  published_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint marketing_campaigns_approval_hash_consistency
    check (approved_at is null or approved_content_hash is not null)
);
create index if not exists marketing_campaigns_workspace_status_idx
  on public.marketing_campaigns(workspace_id,status,created_at desc);
create index if not exists marketing_campaigns_workspace_channel_idx
  on public.marketing_campaigns(workspace_id,channel,created_at desc);
create unique index if not exists marketing_campaigns_content_dedupe_uq
  on public.marketing_campaigns(workspace_id,channel,content_hash);

create table if not exists public.agent_activity_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete cascade,
  run_id uuid,
  agent_name text not null default 'Prime Auto Care Local Agent',
  actor_type text not null default 'system' check (actor_type in ('system','local_agent','owner','staff')),
  action_type text not null check (action_type in (
    'AD_REACHED','AI_EXPLAINED','LEAD_INTERESTED','FOLLOWUP_SENT','REVIEW_SENT',
    'IG_POSTED','WHATSAPP_OPT_OUT','LEAD_CREATED','CAMPAIGN_DRAFTED',
    'OWNER_APPROVED','OWNER_REJECTED','JOB_FAILED','RUNNER_HEARTBEAT','LEAD_BOOKED','REVIEW_REQUESTED'
  )),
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
create unique index if not exists agent_activity_draft_version_uq
  on public.agent_activity_logs(workspace_id, lead_id, action_type, (details->>'draft_version'))
  where action_type = 'CAMPAIGN_DRAFTED' and lead_id is not null and details ? 'draft_version';

-- Only a SHA-256 token hash is stored in Supabase. Plaintext is shown once by the Owner pairing function.
create table if not exists public.pac_local_runner_pairs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete restrict,
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  device_label text not null check (length(btrim(device_label)) between 1 and 120),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  last_seen_at timestamptz,
  revoked_at timestamptz,
  revoked_by uuid references auth.users(id) on delete set null
);
create index if not exists pac_local_runner_pairs_active_idx
  on public.pac_local_runner_pairs(workspace_id, expires_at desc)
  where revoked_at is null;

alter table public.marketing_leads enable row level security;
alter table public.agent_activity_logs enable row level security;
alter table public.pac_local_runner_pairs enable row level security;

revoke all on table public.marketing_leads from public, anon;
revoke all on table public.agent_activity_logs from public, anon;
revoke all on table public.pac_local_runner_pairs from public, anon, authenticated;
revoke all on table public.marketing_leads from authenticated;
revoke all on table public.agent_activity_logs from authenticated;
grant select, update on table public.marketing_leads to authenticated;
grant select on table public.agent_activity_logs to authenticated;
grant all on table public.marketing_leads to service_role;
grant all on table public.agent_activity_logs to service_role;
grant all on table public.pac_local_runner_pairs to service_role;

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

-- Owner-only status changes. The Edge Function remains the only writer for public lead capture.
create or replace function public.washdesk_owner_update_crm_lead_status(
  p_workspace_id uuid,
  p_lead_id uuid,
  p_status text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_rows integer := 0;
  v_action text;
begin
  if v_actor is null or p_status not in ('Booked','Review_Requested') then
    raise exception 'Only the signed-in Workspace Owner may update this CRM status.';
  end if;
  if not exists (
    select 1 from public.washdesk_workspaces w
    where w.id = p_workspace_id
      and (w.owner_auth_user_id = v_actor or exists (
        select 1 from public.washdesk_workspace_members m
        where m.workspace_id = w.id and m.auth_user_id = v_actor and m.role = 'owner'
      ))
  ) then
    raise exception 'Workspace Owner access is required.';
  end if;
  update public.marketing_leads
    set status = p_status, updated_at = now()
    where workspace_id = p_workspace_id and id = p_lead_id;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    return jsonb_build_object('updated',false,'lead_found',false,'status',p_status);
  end if;
  v_action := case when p_status = 'Booked' then 'LEAD_BOOKED' else 'REVIEW_REQUESTED' end;
  insert into public.agent_activity_logs(
    workspace_id, action_type, actor_type, status, lead_id, description, details, finished_at
  ) values (
    p_workspace_id, v_action, 'owner', 'succeeded', p_lead_id,
    case when p_status = 'Booked' then 'Owner marked the lead as booked.' else 'Owner recorded a review request; no message was sent.' end,
    jsonb_build_object('new_status',p_status), now()
  );
  return jsonb_build_object('updated',true,'lead_found',true,'status',p_status);
end;
$function$;

create or replace function public.washdesk_owner_opt_out_whatsapp(
  p_workspace_id uuid,
  p_phone text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_lead_id uuid;
begin
  if v_actor is null or length(btrim(coalesce(p_phone,''))) < 8 then
    raise exception 'A valid Owner session and customer phone are required.';
  end if;
  if not exists (
    select 1 from public.washdesk_workspaces w
    where w.id = p_workspace_id
      and (w.owner_auth_user_id = v_actor or exists (
        select 1 from public.washdesk_workspace_members m
        where m.workspace_id = w.id and m.auth_user_id = v_actor and m.role = 'owner'
      ))
  ) then
    raise exception 'Workspace Owner access is required.';
  end if;
  update public.marketing_leads
    set whatsapp_opt_in = false,
        whatsapp_opt_out_at = now(),
        next_followup_at = null,
        updated_at = now()
    where workspace_id = p_workspace_id and phone = p_phone
    returning id into v_lead_id;
  if v_lead_id is null then
    return jsonb_build_object('opted_out',false,'lead_found',false);
  end if;
  insert into public.agent_activity_logs(
    workspace_id, action_type, actor_type, status, lead_id, description, details, finished_at
  ) values (
    p_workspace_id, 'WHATSAPP_OPT_OUT', 'owner', 'succeeded', v_lead_id,
    'Owner recorded the customer WhatsApp opt-out.',
    jsonb_build_object('source','Owner CRM'), now()
  );
  return jsonb_build_object('opted_out',true,'lead_found',true,'lead_id',v_lead_id);
end;
$function$;

create or replace function public.washdesk_owner_review_crm_draft(
  p_workspace_id uuid,
  p_lead_id uuid,
  p_decision text,
  p_note text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_rows integer := 0;
  v_action text;
begin
  if v_actor is null or p_decision is null or p_decision not in ('approved','rejected') then
    raise exception 'A signed-in Workspace Owner and an approved/rejected decision are required.';
  end if;
  if not exists (
    select 1 from public.washdesk_workspaces w
    where w.id = p_workspace_id
      and (w.owner_auth_user_id = v_actor or exists (
        select 1 from public.washdesk_workspace_members m
        where m.workspace_id = w.id and m.auth_user_id = v_actor and m.role = 'owner'
      ))
  ) then
    raise exception 'Workspace Owner access is required.';
  end if;
  update public.marketing_leads
    set ai_draft_status = p_decision,
        ai_draft_reviewed_at = now(),
        ai_draft_reviewed_by = v_actor,
        ai_draft_review_note = nullif(left(btrim(coalesce(p_note,'')),500),''),
        updated_at = now()
    where workspace_id = p_workspace_id
      and id = p_lead_id
      and ai_draft_status = 'awaiting_approval'
      and nullif(btrim(coalesce(ai_draft_text,'')),'') is not null;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    return jsonb_build_object('updated',false,'lead_found',exists(select 1 from public.marketing_leads where workspace_id=p_workspace_id and id=p_lead_id),'decision',p_decision);
  end if;
  v_action := case when p_decision = 'approved' then 'OWNER_APPROVED' else 'OWNER_REJECTED' end;
  insert into public.agent_activity_logs(
    workspace_id, action_type, actor_type, status, lead_id, description, details, finished_at
  ) values (
    p_workspace_id, v_action, 'owner', 'succeeded', p_lead_id,
    case when p_decision = 'approved'
      then 'Owner approved the AI response draft. No message was sent.'
      else 'Owner rejected the AI response draft. No message was sent.'
    end,
    jsonb_build_object('decision',p_decision,'note',nullif(left(btrim(coalesce(p_note,'')),500),'')), now()
  );
  return jsonb_build_object('updated',true,'decision',p_decision,'message_sent',false);
end;
$function$;

revoke all on function public.washdesk_owner_update_crm_lead_status(uuid,uuid,text) from public, anon;
revoke all on function public.washdesk_owner_opt_out_whatsapp(uuid,text) from public, anon;
grant execute on function public.washdesk_owner_update_crm_lead_status(uuid,uuid,text) to authenticated;
grant execute on function public.washdesk_owner_opt_out_whatsapp(uuid,text) to authenticated;
revoke all on function public.washdesk_owner_review_crm_draft(uuid,uuid,text,text) from public, anon;
grant execute on function public.washdesk_owner_review_crm_draft(uuid,uuid,text,text) to authenticated;

do $realtime$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'marketing_leads'
    ) then
      alter publication supabase_realtime add table public.marketing_leads;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'agent_activity_logs'
    ) then
      alter publication supabase_realtime add table public.agent_activity_logs;
    end if;
  end if;
end;
$realtime$;

commit;
 then
    raise exception 'A signed-in Workspace Owner, valid decision and exact content hash are required.';
  end if;
  if not exists (
    select 1 from public.washdesk_workspaces w
    where w.id = p_workspace_id
      and (w.owner_auth_user_id = v_actor or exists (
        select 1 from public.washdesk_workspace_members m
        where m.workspace_id = w.id and m.auth_user_id = v_actor and m.role = 'owner'
      ))
  ) then
    raise exception 'Workspace Owner access is required.';
  end if;
  update public.marketing_campaigns
    set status = p_decision,
        approved_by = case when p_decision='approved' then v_actor else null end,
        approved_at = case when p_decision='approved' then now() else null end,
        approved_content_hash = case when p_decision='approved' then content_hash else null end,
        owner_note = nullif(left(btrim(coalesce(p_note,'')),500),''),
        updated_at = now()
    where workspace_id = p_workspace_id
      and id = p_campaign_id
      and status = 'awaiting_owner_approval'
      and content_hash = p_expected_content_hash
    returning content_hash, channel into v_hash, v_channel;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    return jsonb_build_object(
      'updated',false,
      'content_changed',exists(select 1 from public.marketing_campaigns where workspace_id=p_workspace_id and id=p_campaign_id and content_hash<>p_expected_content_hash),
      'campaign_found',exists(select 1 from public.marketing_campaigns where workspace_id=p_workspace_id and id=p_campaign_id)
    );
  end if;
  v_action := case when p_decision='approved' then 'OWNER_APPROVED' else 'OWNER_REJECTED' end;
  insert into public.agent_activity_logs(
    workspace_id,action_type,actor_type,status,campaign_id,description,details,finished_at
  ) values (
    p_workspace_id,v_action,'owner','succeeded',p_campaign_id,
    case when p_decision='approved' then 'Owner approved a marketing content draft. No post was published.' else 'Owner rejected a marketing content draft.' end,
    jsonb_build_object('decision',p_decision,'content_hash',v_hash,'channel',v_channel,'note',nullif(left(btrim(coalesce(p_note,'')),500),'')),now()
  );
  return jsonb_build_object('updated',true,'decision',p_decision,'content_hash',v_hash,'published',false);
end;
$function$;

create or replace function public.washdesk_owner_mark_campaign_published(
  p_workspace_id uuid,
  p_campaign_id uuid,
  p_expected_content_hash text,
  p_published_reference text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_rows integer := 0;
  v_channel text;
  v_action text;
begin
  if v_actor is null or coalesce(p_expected_content_hash,'') !~ '^[a-f0-9]{64}
revoke all on function public.washdesk_owner_opt_out_whatsapp(uuid,text) from public, anon;
grant execute on function public.washdesk_owner_update_crm_lead_status(uuid,uuid,text) to authenticated;
grant execute on function public.washdesk_owner_opt_out_whatsapp(uuid,text) to authenticated;
revoke all on function public.washdesk_owner_review_crm_draft(uuid,uuid,text,text) from public, anon;
grant execute on function public.washdesk_owner_review_crm_draft(uuid,uuid,text,text) to authenticated;

do $realtime$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'marketing_leads'
    ) then
      alter publication supabase_realtime add table public.marketing_leads;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'agent_activity_logs'
    ) then
      alter publication supabase_realtime add table public.agent_activity_logs;
    end if;
  end if;
end;
$realtime$;

commit;
),
  status text not null default 'awaiting_owner_approval' check (status in (
    'draft','awaiting_owner_approval','approved','rejected','scheduled',
    'manual_publish_required','published','failed'
  )),
  requires_manual_publish boolean not null default true,
  created_by_agent text not null default 'Prime Auto Care Local Agent',
  created_by uuid references auth.users(id) on delete set null,
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  approved_content_hash text check (approved_content_hash is null or approved_content_hash ~ '^[a-f0-9]{64}
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete cascade,
  run_id uuid,
  agent_name text not null default 'Prime Auto Care Local Agent',
  actor_type text not null default 'system' check (actor_type in ('system','local_agent','owner','staff')),
  action_type text not null check (action_type in (
    'AD_REACHED','AI_EXPLAINED','LEAD_INTERESTED','FOLLOWUP_SENT','REVIEW_SENT',
    'IG_POSTED','WHATSAPP_OPT_OUT','LEAD_CREATED','CAMPAIGN_DRAFTED',
    'OWNER_APPROVED','OWNER_REJECTED','JOB_FAILED','RUNNER_HEARTBEAT','LEAD_BOOKED','REVIEW_REQUESTED'
  )),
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
create unique index if not exists agent_activity_draft_version_uq
  on public.agent_activity_logs(workspace_id, lead_id, action_type, (details->>'draft_version'))
  where action_type = 'CAMPAIGN_DRAFTED' and lead_id is not null and details ? 'draft_version';

-- Only a SHA-256 token hash is stored in Supabase. Plaintext is shown once by the Owner pairing function.
create table if not exists public.pac_local_runner_pairs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete restrict,
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  device_label text not null check (length(btrim(device_label)) between 1 and 120),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  last_seen_at timestamptz,
  revoked_at timestamptz,
  revoked_by uuid references auth.users(id) on delete set null
);
create index if not exists pac_local_runner_pairs_active_idx
  on public.pac_local_runner_pairs(workspace_id, expires_at desc)
  where revoked_at is null;

alter table public.marketing_leads enable row level security;
alter table public.agent_activity_logs enable row level security;
alter table public.pac_local_runner_pairs enable row level security;

revoke all on table public.marketing_leads from public, anon;
revoke all on table public.agent_activity_logs from public, anon;
revoke all on table public.pac_local_runner_pairs from public, anon, authenticated;
revoke all on table public.marketing_leads from authenticated;
revoke all on table public.agent_activity_logs from authenticated;
grant select, update on table public.marketing_leads to authenticated;
grant select on table public.agent_activity_logs to authenticated;
grant all on table public.marketing_leads to service_role;
grant all on table public.agent_activity_logs to service_role;
grant all on table public.pac_local_runner_pairs to service_role;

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

-- Owner-only status changes. The Edge Function remains the only writer for public lead capture.
create or replace function public.washdesk_owner_update_crm_lead_status(
  p_workspace_id uuid,
  p_lead_id uuid,
  p_status text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_rows integer := 0;
  v_action text;
begin
  if v_actor is null or p_status not in ('Booked','Review_Requested') then
    raise exception 'Only the signed-in Workspace Owner may update this CRM status.';
  end if;
  if not exists (
    select 1 from public.washdesk_workspaces w
    where w.id = p_workspace_id
      and (w.owner_auth_user_id = v_actor or exists (
        select 1 from public.washdesk_workspace_members m
        where m.workspace_id = w.id and m.auth_user_id = v_actor and m.role = 'owner'
      ))
  ) then
    raise exception 'Workspace Owner access is required.';
  end if;
  update public.marketing_leads
    set status = p_status, updated_at = now()
    where workspace_id = p_workspace_id and id = p_lead_id;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    return jsonb_build_object('updated',false,'lead_found',false,'status',p_status);
  end if;
  v_action := case when p_status = 'Booked' then 'LEAD_BOOKED' else 'REVIEW_REQUESTED' end;
  insert into public.agent_activity_logs(
    workspace_id, action_type, actor_type, status, lead_id, description, details, finished_at
  ) values (
    p_workspace_id, v_action, 'owner', 'succeeded', p_lead_id,
    case when p_status = 'Booked' then 'Owner marked the lead as booked.' else 'Owner recorded a review request; no message was sent.' end,
    jsonb_build_object('new_status',p_status), now()
  );
  return jsonb_build_object('updated',true,'lead_found',true,'status',p_status);
end;
$function$;

create or replace function public.washdesk_owner_opt_out_whatsapp(
  p_workspace_id uuid,
  p_phone text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_lead_id uuid;
begin
  if v_actor is null or length(btrim(coalesce(p_phone,''))) < 8 then
    raise exception 'A valid Owner session and customer phone are required.';
  end if;
  if not exists (
    select 1 from public.washdesk_workspaces w
    where w.id = p_workspace_id
      and (w.owner_auth_user_id = v_actor or exists (
        select 1 from public.washdesk_workspace_members m
        where m.workspace_id = w.id and m.auth_user_id = v_actor and m.role = 'owner'
      ))
  ) then
    raise exception 'Workspace Owner access is required.';
  end if;
  update public.marketing_leads
    set whatsapp_opt_in = false,
        whatsapp_opt_out_at = now(),
        next_followup_at = null,
        updated_at = now()
    where workspace_id = p_workspace_id and phone = p_phone
    returning id into v_lead_id;
  if v_lead_id is null then
    return jsonb_build_object('opted_out',false,'lead_found',false);
  end if;
  insert into public.agent_activity_logs(
    workspace_id, action_type, actor_type, status, lead_id, description, details, finished_at
  ) values (
    p_workspace_id, 'WHATSAPP_OPT_OUT', 'owner', 'succeeded', v_lead_id,
    'Owner recorded the customer WhatsApp opt-out.',
    jsonb_build_object('source','Owner CRM'), now()
  );
  return jsonb_build_object('opted_out',true,'lead_found',true,'lead_id',v_lead_id);
end;
$function$;

create or replace function public.washdesk_owner_review_crm_draft(
  p_workspace_id uuid,
  p_lead_id uuid,
  p_decision text,
  p_note text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_rows integer := 0;
  v_action text;
begin
  if v_actor is null or p_decision is null or p_decision not in ('approved','rejected') then
    raise exception 'A signed-in Workspace Owner and an approved/rejected decision are required.';
  end if;
  if not exists (
    select 1 from public.washdesk_workspaces w
    where w.id = p_workspace_id
      and (w.owner_auth_user_id = v_actor or exists (
        select 1 from public.washdesk_workspace_members m
        where m.workspace_id = w.id and m.auth_user_id = v_actor and m.role = 'owner'
      ))
  ) then
    raise exception 'Workspace Owner access is required.';
  end if;
  update public.marketing_leads
    set ai_draft_status = p_decision,
        ai_draft_reviewed_at = now(),
        ai_draft_reviewed_by = v_actor,
        ai_draft_review_note = nullif(left(btrim(coalesce(p_note,'')),500),''),
        updated_at = now()
    where workspace_id = p_workspace_id
      and id = p_lead_id
      and ai_draft_status = 'awaiting_approval'
      and nullif(btrim(coalesce(ai_draft_text,'')),'') is not null;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    return jsonb_build_object('updated',false,'lead_found',exists(select 1 from public.marketing_leads where workspace_id=p_workspace_id and id=p_lead_id),'decision',p_decision);
  end if;
  v_action := case when p_decision = 'approved' then 'OWNER_APPROVED' else 'OWNER_REJECTED' end;
  insert into public.agent_activity_logs(
    workspace_id, action_type, actor_type, status, lead_id, description, details, finished_at
  ) values (
    p_workspace_id, v_action, 'owner', 'succeeded', p_lead_id,
    case when p_decision = 'approved'
      then 'Owner approved the AI response draft. No message was sent.'
      else 'Owner rejected the AI response draft. No message was sent.'
    end,
    jsonb_build_object('decision',p_decision,'note',nullif(left(btrim(coalesce(p_note,'')),500),'')), now()
  );
  return jsonb_build_object('updated',true,'decision',p_decision,'message_sent',false);
end;
$function$;

revoke all on function public.washdesk_owner_update_crm_lead_status(uuid,uuid,text) from public, anon;
revoke all on function public.washdesk_owner_opt_out_whatsapp(uuid,text) from public, anon;
grant execute on function public.washdesk_owner_update_crm_lead_status(uuid,uuid,text) to authenticated;
grant execute on function public.washdesk_owner_opt_out_whatsapp(uuid,text) to authenticated;
revoke all on function public.washdesk_owner_review_crm_draft(uuid,uuid,text,text) from public, anon;
grant execute on function public.washdesk_owner_review_crm_draft(uuid,uuid,text,text) to authenticated;

do $realtime$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'marketing_leads'
    ) then
      alter publication supabase_realtime add table public.marketing_leads;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'agent_activity_logs'
    ) then
      alter publication supabase_realtime add table public.agent_activity_logs;
    end if;
  end if;
end;
$realtime$;

commit;
),
  owner_note text,
  scheduled_at timestamptz,
  published_at timestamptz,
  published_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint marketing_campaigns_approval_hash_consistency
    check (approved_at is null or approved_content_hash is not null)
);
create index if not exists marketing_campaigns_workspace_status_idx
  on public.marketing_campaigns(workspace_id,status,created_at desc);
create index if not exists marketing_campaigns_workspace_channel_idx
  on public.marketing_campaigns(workspace_id,channel,created_at desc);
create unique index if not exists marketing_campaigns_content_dedupe_uq
  on public.marketing_campaigns(workspace_id,channel,content_hash);

create table if not exists public.agent_activity_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete cascade,
  run_id uuid,
  agent_name text not null default 'Prime Auto Care Local Agent',
  actor_type text not null default 'system' check (actor_type in ('system','local_agent','owner','staff')),
  action_type text not null check (action_type in (
    'AD_REACHED','AI_EXPLAINED','LEAD_INTERESTED','FOLLOWUP_SENT','REVIEW_SENT',
    'IG_POSTED','WHATSAPP_OPT_OUT','LEAD_CREATED','CAMPAIGN_DRAFTED',
    'OWNER_APPROVED','OWNER_REJECTED','JOB_FAILED','RUNNER_HEARTBEAT','LEAD_BOOKED','REVIEW_REQUESTED'
  )),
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
create unique index if not exists agent_activity_draft_version_uq
  on public.agent_activity_logs(workspace_id, lead_id, action_type, (details->>'draft_version'))
  where action_type = 'CAMPAIGN_DRAFTED' and lead_id is not null and details ? 'draft_version';

-- Only a SHA-256 token hash is stored in Supabase. Plaintext is shown once by the Owner pairing function.
create table if not exists public.pac_local_runner_pairs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete restrict,
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  device_label text not null check (length(btrim(device_label)) between 1 and 120),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  last_seen_at timestamptz,
  revoked_at timestamptz,
  revoked_by uuid references auth.users(id) on delete set null
);
create index if not exists pac_local_runner_pairs_active_idx
  on public.pac_local_runner_pairs(workspace_id, expires_at desc)
  where revoked_at is null;

alter table public.marketing_leads enable row level security;
alter table public.agent_activity_logs enable row level security;
alter table public.pac_local_runner_pairs enable row level security;

revoke all on table public.marketing_leads from public, anon;
revoke all on table public.agent_activity_logs from public, anon;
revoke all on table public.pac_local_runner_pairs from public, anon, authenticated;
revoke all on table public.marketing_leads from authenticated;
revoke all on table public.agent_activity_logs from authenticated;
grant select, update on table public.marketing_leads to authenticated;
grant select on table public.agent_activity_logs to authenticated;
grant all on table public.marketing_leads to service_role;
grant all on table public.agent_activity_logs to service_role;
grant all on table public.pac_local_runner_pairs to service_role;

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

-- Owner-only status changes. The Edge Function remains the only writer for public lead capture.
create or replace function public.washdesk_owner_update_crm_lead_status(
  p_workspace_id uuid,
  p_lead_id uuid,
  p_status text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_rows integer := 0;
  v_action text;
begin
  if v_actor is null or p_status not in ('Booked','Review_Requested') then
    raise exception 'Only the signed-in Workspace Owner may update this CRM status.';
  end if;
  if not exists (
    select 1 from public.washdesk_workspaces w
    where w.id = p_workspace_id
      and (w.owner_auth_user_id = v_actor or exists (
        select 1 from public.washdesk_workspace_members m
        where m.workspace_id = w.id and m.auth_user_id = v_actor and m.role = 'owner'
      ))
  ) then
    raise exception 'Workspace Owner access is required.';
  end if;
  update public.marketing_leads
    set status = p_status, updated_at = now()
    where workspace_id = p_workspace_id and id = p_lead_id;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    return jsonb_build_object('updated',false,'lead_found',false,'status',p_status);
  end if;
  v_action := case when p_status = 'Booked' then 'LEAD_BOOKED' else 'REVIEW_REQUESTED' end;
  insert into public.agent_activity_logs(
    workspace_id, action_type, actor_type, status, lead_id, description, details, finished_at
  ) values (
    p_workspace_id, v_action, 'owner', 'succeeded', p_lead_id,
    case when p_status = 'Booked' then 'Owner marked the lead as booked.' else 'Owner recorded a review request; no message was sent.' end,
    jsonb_build_object('new_status',p_status), now()
  );
  return jsonb_build_object('updated',true,'lead_found',true,'status',p_status);
end;
$function$;

create or replace function public.washdesk_owner_opt_out_whatsapp(
  p_workspace_id uuid,
  p_phone text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_lead_id uuid;
begin
  if v_actor is null or length(btrim(coalesce(p_phone,''))) < 8 then
    raise exception 'A valid Owner session and customer phone are required.';
  end if;
  if not exists (
    select 1 from public.washdesk_workspaces w
    where w.id = p_workspace_id
      and (w.owner_auth_user_id = v_actor or exists (
        select 1 from public.washdesk_workspace_members m
        where m.workspace_id = w.id and m.auth_user_id = v_actor and m.role = 'owner'
      ))
  ) then
    raise exception 'Workspace Owner access is required.';
  end if;
  update public.marketing_leads
    set whatsapp_opt_in = false,
        whatsapp_opt_out_at = now(),
        next_followup_at = null,
        updated_at = now()
    where workspace_id = p_workspace_id and phone = p_phone
    returning id into v_lead_id;
  if v_lead_id is null then
    return jsonb_build_object('opted_out',false,'lead_found',false);
  end if;
  insert into public.agent_activity_logs(
    workspace_id, action_type, actor_type, status, lead_id, description, details, finished_at
  ) values (
    p_workspace_id, 'WHATSAPP_OPT_OUT', 'owner', 'succeeded', v_lead_id,
    'Owner recorded the customer WhatsApp opt-out.',
    jsonb_build_object('source','Owner CRM'), now()
  );
  return jsonb_build_object('opted_out',true,'lead_found',true,'lead_id',v_lead_id);
end;
$function$;

create or replace function public.washdesk_owner_review_crm_draft(
  p_workspace_id uuid,
  p_lead_id uuid,
  p_decision text,
  p_note text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_rows integer := 0;
  v_action text;
begin
  if v_actor is null or p_decision is null or p_decision not in ('approved','rejected') then
    raise exception 'A signed-in Workspace Owner and an approved/rejected decision are required.';
  end if;
  if not exists (
    select 1 from public.washdesk_workspaces w
    where w.id = p_workspace_id
      and (w.owner_auth_user_id = v_actor or exists (
        select 1 from public.washdesk_workspace_members m
        where m.workspace_id = w.id and m.auth_user_id = v_actor and m.role = 'owner'
      ))
  ) then
    raise exception 'Workspace Owner access is required.';
  end if;
  update public.marketing_leads
    set ai_draft_status = p_decision,
        ai_draft_reviewed_at = now(),
        ai_draft_reviewed_by = v_actor,
        ai_draft_review_note = nullif(left(btrim(coalesce(p_note,'')),500),''),
        updated_at = now()
    where workspace_id = p_workspace_id
      and id = p_lead_id
      and ai_draft_status = 'awaiting_approval'
      and nullif(btrim(coalesce(ai_draft_text,'')),'') is not null;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    return jsonb_build_object('updated',false,'lead_found',exists(select 1 from public.marketing_leads where workspace_id=p_workspace_id and id=p_lead_id),'decision',p_decision);
  end if;
  v_action := case when p_decision = 'approved' then 'OWNER_APPROVED' else 'OWNER_REJECTED' end;
  insert into public.agent_activity_logs(
    workspace_id, action_type, actor_type, status, lead_id, description, details, finished_at
  ) values (
    p_workspace_id, v_action, 'owner', 'succeeded', p_lead_id,
    case when p_decision = 'approved'
      then 'Owner approved the AI response draft. No message was sent.'
      else 'Owner rejected the AI response draft. No message was sent.'
    end,
    jsonb_build_object('decision',p_decision,'note',nullif(left(btrim(coalesce(p_note,'')),500),'')), now()
  );
  return jsonb_build_object('updated',true,'decision',p_decision,'message_sent',false);
end;
$function$;

revoke all on function public.washdesk_owner_update_crm_lead_status(uuid,uuid,text) from public, anon;
revoke all on function public.washdesk_owner_opt_out_whatsapp(uuid,text) from public, anon;
grant execute on function public.washdesk_owner_update_crm_lead_status(uuid,uuid,text) to authenticated;
grant execute on function public.washdesk_owner_opt_out_whatsapp(uuid,text) to authenticated;
revoke all on function public.washdesk_owner_review_crm_draft(uuid,uuid,text,text) from public, anon;
grant execute on function public.washdesk_owner_review_crm_draft(uuid,uuid,text,text) to authenticated;

do $realtime$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'marketing_leads'
    ) then
      alter publication supabase_realtime add table public.marketing_leads;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'agent_activity_logs'
    ) then
      alter publication supabase_realtime add table public.agent_activity_logs;
    end if;
  end if;
end;
$realtime$;

commit;

     or length(btrim(coalesce(p_published_reference,''))) < 8
     or p_published_reference !~ '^https://'
  then raise exception 'Owner session, exact approved content hash and public HTTPS post reference are required.'; end if;
  if not exists (
    select 1 from public.washdesk_workspaces w
    where w.id = p_workspace_id
      and (w.owner_auth_user_id = v_actor or exists (
        select 1 from public.washdesk_workspace_members m
        where m.workspace_id = w.id and m.auth_user_id = v_actor and m.role = 'owner'
      ))
  ) then raise exception 'Workspace Owner access is required.'; end if;
  update public.marketing_campaigns
    set status='published',published_at=now(),published_reference=left(btrim(p_published_reference),1000),updated_at=now()
    where workspace_id=p_workspace_id and id=p_campaign_id
      and status='approved' and requires_manual_publish=true
      and content_hash=p_expected_content_hash
      and approved_content_hash=p_expected_content_hash
    returning channel into v_channel;
  get diagnostics v_rows = row_count;
  if v_rows=0 then return jsonb_build_object('updated',false,'published',false,'reason','approval_or_content_hash_mismatch'); end if;
  v_action := case when v_channel like 'instagram_%' then 'IG_POSTED' else 'CAMPAIGN_PUBLISHED' end;
  insert into public.agent_activity_logs(workspace_id,action_type,actor_type,status,campaign_id,description,details,finished_at)
  values(p_workspace_id,v_action,'owner','succeeded',p_campaign_id,'Owner recorded a manually published marketing campaign.',jsonb_build_object('channel',v_channel,'published_reference',left(btrim(p_published_reference),1000),'content_hash',p_expected_content_hash),now());
  return jsonb_build_object('updated',true,'published',true,'channel',v_channel);
end;
$function$;

revoke all on function public.washdesk_owner_update_crm_lead_status(uuid,uuid,text) from public, anon;
revoke all on function public.washdesk_owner_opt_out_whatsapp(uuid,text) from public, anon;
grant execute on function public.washdesk_owner_update_crm_lead_status(uuid,uuid,text) to authenticated;
grant execute on function public.washdesk_owner_opt_out_whatsapp(uuid,text) to authenticated;
revoke all on function public.washdesk_owner_review_crm_draft(uuid,uuid,text,text) from public, anon;
grant execute on function public.washdesk_owner_review_crm_draft(uuid,uuid,text,text) to authenticated;

do $realtime$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'marketing_leads'
    ) then
      alter publication supabase_realtime add table public.marketing_leads;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'agent_activity_logs'
    ) then
      alter publication supabase_realtime add table public.agent_activity_logs;
    end if;
  end if;
end;
$realtime$;

commit;
),
  status text not null default 'awaiting_owner_approval' check (status in (
    'draft','awaiting_owner_approval','approved','rejected','scheduled',
    'manual_publish_required','published','failed'
  )),
  requires_manual_publish boolean not null default true,
  created_by_agent text not null default 'Prime Auto Care Local Agent',
  created_by uuid references auth.users(id) on delete set null,
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  approved_content_hash text check (approved_content_hash is null or approved_content_hash ~ '^[a-f0-9]{64}
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete cascade,
  run_id uuid,
  agent_name text not null default 'Prime Auto Care Local Agent',
  actor_type text not null default 'system' check (actor_type in ('system','local_agent','owner','staff')),
  action_type text not null check (action_type in (
    'AD_REACHED','AI_EXPLAINED','LEAD_INTERESTED','FOLLOWUP_SENT','REVIEW_SENT',
    'IG_POSTED','WHATSAPP_OPT_OUT','LEAD_CREATED','CAMPAIGN_DRAFTED',
    'OWNER_APPROVED','OWNER_REJECTED','JOB_FAILED','RUNNER_HEARTBEAT','LEAD_BOOKED','REVIEW_REQUESTED'
  )),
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
create unique index if not exists agent_activity_draft_version_uq
  on public.agent_activity_logs(workspace_id, lead_id, action_type, (details->>'draft_version'))
  where action_type = 'CAMPAIGN_DRAFTED' and lead_id is not null and details ? 'draft_version';

-- Only a SHA-256 token hash is stored in Supabase. Plaintext is shown once by the Owner pairing function.
create table if not exists public.pac_local_runner_pairs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete restrict,
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  device_label text not null check (length(btrim(device_label)) between 1 and 120),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  last_seen_at timestamptz,
  revoked_at timestamptz,
  revoked_by uuid references auth.users(id) on delete set null
);
create index if not exists pac_local_runner_pairs_active_idx
  on public.pac_local_runner_pairs(workspace_id, expires_at desc)
  where revoked_at is null;

alter table public.marketing_leads enable row level security;
alter table public.agent_activity_logs enable row level security;
alter table public.pac_local_runner_pairs enable row level security;

revoke all on table public.marketing_leads from public, anon;
revoke all on table public.agent_activity_logs from public, anon;
revoke all on table public.pac_local_runner_pairs from public, anon, authenticated;
revoke all on table public.marketing_leads from authenticated;
revoke all on table public.agent_activity_logs from authenticated;
grant select, update on table public.marketing_leads to authenticated;
grant select on table public.agent_activity_logs to authenticated;
grant all on table public.marketing_leads to service_role;
grant all on table public.agent_activity_logs to service_role;
grant all on table public.pac_local_runner_pairs to service_role;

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

-- Owner-only status changes. The Edge Function remains the only writer for public lead capture.
create or replace function public.washdesk_owner_update_crm_lead_status(
  p_workspace_id uuid,
  p_lead_id uuid,
  p_status text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_rows integer := 0;
  v_action text;
begin
  if v_actor is null or p_status not in ('Booked','Review_Requested') then
    raise exception 'Only the signed-in Workspace Owner may update this CRM status.';
  end if;
  if not exists (
    select 1 from public.washdesk_workspaces w
    where w.id = p_workspace_id
      and (w.owner_auth_user_id = v_actor or exists (
        select 1 from public.washdesk_workspace_members m
        where m.workspace_id = w.id and m.auth_user_id = v_actor and m.role = 'owner'
      ))
  ) then
    raise exception 'Workspace Owner access is required.';
  end if;
  update public.marketing_leads
    set status = p_status, updated_at = now()
    where workspace_id = p_workspace_id and id = p_lead_id;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    return jsonb_build_object('updated',false,'lead_found',false,'status',p_status);
  end if;
  v_action := case when p_status = 'Booked' then 'LEAD_BOOKED' else 'REVIEW_REQUESTED' end;
  insert into public.agent_activity_logs(
    workspace_id, action_type, actor_type, status, lead_id, description, details, finished_at
  ) values (
    p_workspace_id, v_action, 'owner', 'succeeded', p_lead_id,
    case when p_status = 'Booked' then 'Owner marked the lead as booked.' else 'Owner recorded a review request; no message was sent.' end,
    jsonb_build_object('new_status',p_status), now()
  );
  return jsonb_build_object('updated',true,'lead_found',true,'status',p_status);
end;
$function$;

create or replace function public.washdesk_owner_opt_out_whatsapp(
  p_workspace_id uuid,
  p_phone text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_lead_id uuid;
begin
  if v_actor is null or length(btrim(coalesce(p_phone,''))) < 8 then
    raise exception 'A valid Owner session and customer phone are required.';
  end if;
  if not exists (
    select 1 from public.washdesk_workspaces w
    where w.id = p_workspace_id
      and (w.owner_auth_user_id = v_actor or exists (
        select 1 from public.washdesk_workspace_members m
        where m.workspace_id = w.id and m.auth_user_id = v_actor and m.role = 'owner'
      ))
  ) then
    raise exception 'Workspace Owner access is required.';
  end if;
  update public.marketing_leads
    set whatsapp_opt_in = false,
        whatsapp_opt_out_at = now(),
        next_followup_at = null,
        updated_at = now()
    where workspace_id = p_workspace_id and phone = p_phone
    returning id into v_lead_id;
  if v_lead_id is null then
    return jsonb_build_object('opted_out',false,'lead_found',false);
  end if;
  insert into public.agent_activity_logs(
    workspace_id, action_type, actor_type, status, lead_id, description, details, finished_at
  ) values (
    p_workspace_id, 'WHATSAPP_OPT_OUT', 'owner', 'succeeded', v_lead_id,
    'Owner recorded the customer WhatsApp opt-out.',
    jsonb_build_object('source','Owner CRM'), now()
  );
  return jsonb_build_object('opted_out',true,'lead_found',true,'lead_id',v_lead_id);
end;
$function$;

create or replace function public.washdesk_owner_review_crm_draft(
  p_workspace_id uuid,
  p_lead_id uuid,
  p_decision text,
  p_note text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_rows integer := 0;
  v_action text;
begin
  if v_actor is null or p_decision is null or p_decision not in ('approved','rejected') then
    raise exception 'A signed-in Workspace Owner and an approved/rejected decision are required.';
  end if;
  if not exists (
    select 1 from public.washdesk_workspaces w
    where w.id = p_workspace_id
      and (w.owner_auth_user_id = v_actor or exists (
        select 1 from public.washdesk_workspace_members m
        where m.workspace_id = w.id and m.auth_user_id = v_actor and m.role = 'owner'
      ))
  ) then
    raise exception 'Workspace Owner access is required.';
  end if;
  update public.marketing_leads
    set ai_draft_status = p_decision,
        ai_draft_reviewed_at = now(),
        ai_draft_reviewed_by = v_actor,
        ai_draft_review_note = nullif(left(btrim(coalesce(p_note,'')),500),''),
        updated_at = now()
    where workspace_id = p_workspace_id
      and id = p_lead_id
      and ai_draft_status = 'awaiting_approval'
      and nullif(btrim(coalesce(ai_draft_text,'')),'') is not null;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    return jsonb_build_object('updated',false,'lead_found',exists(select 1 from public.marketing_leads where workspace_id=p_workspace_id and id=p_lead_id),'decision',p_decision);
  end if;
  v_action := case when p_decision = 'approved' then 'OWNER_APPROVED' else 'OWNER_REJECTED' end;
  insert into public.agent_activity_logs(
    workspace_id, action_type, actor_type, status, lead_id, description, details, finished_at
  ) values (
    p_workspace_id, v_action, 'owner', 'succeeded', p_lead_id,
    case when p_decision = 'approved'
      then 'Owner approved the AI response draft. No message was sent.'
      else 'Owner rejected the AI response draft. No message was sent.'
    end,
    jsonb_build_object('decision',p_decision,'note',nullif(left(btrim(coalesce(p_note,'')),500),'')), now()
  );
  return jsonb_build_object('updated',true,'decision',p_decision,'message_sent',false);
end;
$function$;

revoke all on function public.washdesk_owner_update_crm_lead_status(uuid,uuid,text) from public, anon;
revoke all on function public.washdesk_owner_opt_out_whatsapp(uuid,text) from public, anon;
grant execute on function public.washdesk_owner_update_crm_lead_status(uuid,uuid,text) to authenticated;
grant execute on function public.washdesk_owner_opt_out_whatsapp(uuid,text) to authenticated;
revoke all on function public.washdesk_owner_review_crm_draft(uuid,uuid,text,text) from public, anon;
grant execute on function public.washdesk_owner_review_crm_draft(uuid,uuid,text,text) to authenticated;

do $realtime$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'marketing_leads'
    ) then
      alter publication supabase_realtime add table public.marketing_leads;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'agent_activity_logs'
    ) then
      alter publication supabase_realtime add table public.agent_activity_logs;
    end if;
  end if;
end;
$realtime$;

commit;
),
  owner_note text,
  scheduled_at timestamptz,
  published_at timestamptz,
  published_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint marketing_campaigns_approval_hash_consistency
    check (approved_at is null or approved_content_hash is not null)
);
create index if not exists marketing_campaigns_workspace_status_idx
  on public.marketing_campaigns(workspace_id,status,created_at desc);
create index if not exists marketing_campaigns_workspace_channel_idx
  on public.marketing_campaigns(workspace_id,channel,created_at desc);
create unique index if not exists marketing_campaigns_content_dedupe_uq
  on public.marketing_campaigns(workspace_id,channel,content_hash);

create table if not exists public.agent_activity_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete cascade,
  run_id uuid,
  agent_name text not null default 'Prime Auto Care Local Agent',
  actor_type text not null default 'system' check (actor_type in ('system','local_agent','owner','staff')),
  action_type text not null check (action_type in (
    'AD_REACHED','AI_EXPLAINED','LEAD_INTERESTED','FOLLOWUP_SENT','REVIEW_SENT',
    'IG_POSTED','WHATSAPP_OPT_OUT','LEAD_CREATED','CAMPAIGN_DRAFTED',
    'OWNER_APPROVED','OWNER_REJECTED','JOB_FAILED','RUNNER_HEARTBEAT','LEAD_BOOKED','REVIEW_REQUESTED'
  )),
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
create unique index if not exists agent_activity_draft_version_uq
  on public.agent_activity_logs(workspace_id, lead_id, action_type, (details->>'draft_version'))
  where action_type = 'CAMPAIGN_DRAFTED' and lead_id is not null and details ? 'draft_version';

-- Only a SHA-256 token hash is stored in Supabase. Plaintext is shown once by the Owner pairing function.
create table if not exists public.pac_local_runner_pairs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete restrict,
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  device_label text not null check (length(btrim(device_label)) between 1 and 120),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  last_seen_at timestamptz,
  revoked_at timestamptz,
  revoked_by uuid references auth.users(id) on delete set null
);
create index if not exists pac_local_runner_pairs_active_idx
  on public.pac_local_runner_pairs(workspace_id, expires_at desc)
  where revoked_at is null;

alter table public.marketing_leads enable row level security;
alter table public.agent_activity_logs enable row level security;
alter table public.pac_local_runner_pairs enable row level security;

revoke all on table public.marketing_leads from public, anon;
revoke all on table public.agent_activity_logs from public, anon;
revoke all on table public.pac_local_runner_pairs from public, anon, authenticated;
revoke all on table public.marketing_leads from authenticated;
revoke all on table public.agent_activity_logs from authenticated;
grant select, update on table public.marketing_leads to authenticated;
grant select on table public.agent_activity_logs to authenticated;
grant all on table public.marketing_leads to service_role;
grant all on table public.agent_activity_logs to service_role;
grant all on table public.pac_local_runner_pairs to service_role;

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

-- Owner-only status changes. The Edge Function remains the only writer for public lead capture.
create or replace function public.washdesk_owner_update_crm_lead_status(
  p_workspace_id uuid,
  p_lead_id uuid,
  p_status text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_rows integer := 0;
  v_action text;
begin
  if v_actor is null or p_status not in ('Booked','Review_Requested') then
    raise exception 'Only the signed-in Workspace Owner may update this CRM status.';
  end if;
  if not exists (
    select 1 from public.washdesk_workspaces w
    where w.id = p_workspace_id
      and (w.owner_auth_user_id = v_actor or exists (
        select 1 from public.washdesk_workspace_members m
        where m.workspace_id = w.id and m.auth_user_id = v_actor and m.role = 'owner'
      ))
  ) then
    raise exception 'Workspace Owner access is required.';
  end if;
  update public.marketing_leads
    set status = p_status, updated_at = now()
    where workspace_id = p_workspace_id and id = p_lead_id;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    return jsonb_build_object('updated',false,'lead_found',false,'status',p_status);
  end if;
  v_action := case when p_status = 'Booked' then 'LEAD_BOOKED' else 'REVIEW_REQUESTED' end;
  insert into public.agent_activity_logs(
    workspace_id, action_type, actor_type, status, lead_id, description, details, finished_at
  ) values (
    p_workspace_id, v_action, 'owner', 'succeeded', p_lead_id,
    case when p_status = 'Booked' then 'Owner marked the lead as booked.' else 'Owner recorded a review request; no message was sent.' end,
    jsonb_build_object('new_status',p_status), now()
  );
  return jsonb_build_object('updated',true,'lead_found',true,'status',p_status);
end;
$function$;

create or replace function public.washdesk_owner_opt_out_whatsapp(
  p_workspace_id uuid,
  p_phone text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_lead_id uuid;
begin
  if v_actor is null or length(btrim(coalesce(p_phone,''))) < 8 then
    raise exception 'A valid Owner session and customer phone are required.';
  end if;
  if not exists (
    select 1 from public.washdesk_workspaces w
    where w.id = p_workspace_id
      and (w.owner_auth_user_id = v_actor or exists (
        select 1 from public.washdesk_workspace_members m
        where m.workspace_id = w.id and m.auth_user_id = v_actor and m.role = 'owner'
      ))
  ) then
    raise exception 'Workspace Owner access is required.';
  end if;
  update public.marketing_leads
    set whatsapp_opt_in = false,
        whatsapp_opt_out_at = now(),
        next_followup_at = null,
        updated_at = now()
    where workspace_id = p_workspace_id and phone = p_phone
    returning id into v_lead_id;
  if v_lead_id is null then
    return jsonb_build_object('opted_out',false,'lead_found',false);
  end if;
  insert into public.agent_activity_logs(
    workspace_id, action_type, actor_type, status, lead_id, description, details, finished_at
  ) values (
    p_workspace_id, 'WHATSAPP_OPT_OUT', 'owner', 'succeeded', v_lead_id,
    'Owner recorded the customer WhatsApp opt-out.',
    jsonb_build_object('source','Owner CRM'), now()
  );
  return jsonb_build_object('opted_out',true,'lead_found',true,'lead_id',v_lead_id);
end;
$function$;

create or replace function public.washdesk_owner_review_crm_draft(
  p_workspace_id uuid,
  p_lead_id uuid,
  p_decision text,
  p_note text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_rows integer := 0;
  v_action text;
begin
  if v_actor is null or p_decision is null or p_decision not in ('approved','rejected') then
    raise exception 'A signed-in Workspace Owner and an approved/rejected decision are required.';
  end if;
  if not exists (
    select 1 from public.washdesk_workspaces w
    where w.id = p_workspace_id
      and (w.owner_auth_user_id = v_actor or exists (
        select 1 from public.washdesk_workspace_members m
        where m.workspace_id = w.id and m.auth_user_id = v_actor and m.role = 'owner'
      ))
  ) then
    raise exception 'Workspace Owner access is required.';
  end if;
  update public.marketing_leads
    set ai_draft_status = p_decision,
        ai_draft_reviewed_at = now(),
        ai_draft_reviewed_by = v_actor,
        ai_draft_review_note = nullif(left(btrim(coalesce(p_note,'')),500),''),
        updated_at = now()
    where workspace_id = p_workspace_id
      and id = p_lead_id
      and ai_draft_status = 'awaiting_approval'
      and nullif(btrim(coalesce(ai_draft_text,'')),'') is not null;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    return jsonb_build_object('updated',false,'lead_found',exists(select 1 from public.marketing_leads where workspace_id=p_workspace_id and id=p_lead_id),'decision',p_decision);
  end if;
  v_action := case when p_decision = 'approved' then 'OWNER_APPROVED' else 'OWNER_REJECTED' end;
  insert into public.agent_activity_logs(
    workspace_id, action_type, actor_type, status, lead_id, description, details, finished_at
  ) values (
    p_workspace_id, v_action, 'owner', 'succeeded', p_lead_id,
    case when p_decision = 'approved'
      then 'Owner approved the AI response draft. No message was sent.'
      else 'Owner rejected the AI response draft. No message was sent.'
    end,
    jsonb_build_object('decision',p_decision,'note',nullif(left(btrim(coalesce(p_note,'')),500),'')), now()
  );
  return jsonb_build_object('updated',true,'decision',p_decision,'message_sent',false);
end;
$function$;

revoke all on function public.washdesk_owner_update_crm_lead_status(uuid,uuid,text) from public, anon;
revoke all on function public.washdesk_owner_opt_out_whatsapp(uuid,text) from public, anon;
grant execute on function public.washdesk_owner_update_crm_lead_status(uuid,uuid,text) to authenticated;
grant execute on function public.washdesk_owner_opt_out_whatsapp(uuid,text) to authenticated;
revoke all on function public.washdesk_owner_review_crm_draft(uuid,uuid,text,text) from public, anon;
grant execute on function public.washdesk_owner_review_crm_draft(uuid,uuid,text,text) to authenticated;

do $realtime$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'marketing_leads'
    ) then
      alter publication supabase_realtime add table public.marketing_leads;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'agent_activity_logs'
    ) then
      alter publication supabase_realtime add table public.agent_activity_logs;
    end if;
  end if;
end;
$realtime$;

commit;
