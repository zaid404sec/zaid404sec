\set ON_ERROR_STOP on
create extension if not exists pgcrypto;

do $roles$
begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role nologin; end if;
end;
$roles$;

create schema if not exists auth;
create table auth.users(id uuid primary key);
create or replace function auth.uid()
returns uuid language sql stable
as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;

create table public.washdesk_workspaces(
  id uuid primary key,
  singleton_key boolean not null unique default true,
  owner_auth_user_id uuid references auth.users(id)
);
create table public.washdesk_workspace_members(
  workspace_id uuid not null references public.washdesk_workspaces(id),
  auth_user_id uuid not null references auth.users(id),
  role text not null,
  primary key(workspace_id,auth_user_id)
);
create table public.pac_communication_jobs(id uuid primary key);

insert into auth.users(id) values
 ('11111111-1111-4111-8111-111111111111'),
 ('22222222-2222-4222-8222-222222222222'),
 ('33333333-3333-4333-8333-333333333333');
insert into public.washdesk_workspaces(id,singleton_key,owner_auth_user_id)
 values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',true,'11111111-1111-4111-8111-111111111111');
insert into public.washdesk_workspace_members(workspace_id,auth_user_id,role) values
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','11111111-1111-4111-8111-111111111111','owner'),
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','22222222-2222-4222-8222-222222222222','staff');

-- Match the baseline Supabase grants used by the Owner workspace RLS policies.
grant select on public.washdesk_workspaces, public.washdesk_workspace_members to authenticated;

set app.pac_verified_backup_sha256 = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
set app.pac_staging_validation_sha256 = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
set app.pac_restore_rehearsal_verified = 'YES';
set app.pac_owner_approved_secure_lead_model = 'APPROVED';
set app.pac_owner_approval_reference = 'ISOLATED-CI-APPROVAL';

\ir ../supabase/migrations/20261230000100_ai_marketing_crm.sql

insert into public.marketing_leads(id,workspace_id,name,phone,source,whatsapp_opt_in,whatsapp_opt_in_at,whatsapp_opt_in_source,ai_draft_text,ai_draft_status,ai_draft_version,ai_draft_created_at)
values('dddddddd-dddd-4ddd-8ddd-dddddddddddd','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Regression Lead','+919900000001','Vercel_Main',true,now(),'Regression consent','Please visit us for your service enquiry.','awaiting_approval',1,now()),
('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Second Regression Lead','+919900000002','Vercel_Booking',false,null,null,'Your booking enquiry has been received.','awaiting_approval',1,now());
insert into public.marketing_campaigns(
  id,workspace_id,title,channel,objective,target_audience,draft_content,content_hash,status,requires_manual_publish
) values (
  'ffffffff-ffff-4fff-8fff-ffffffffffff','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'Regression Campaign Draft','instagram_reel','Local awareness','Surat car owners',
  'A draft caption for Owner review.','cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
  'awaiting_owner_approval',true
);
insert into public.agent_activity_logs(workspace_id,action_type,status,campaign_id,description,details)
values(
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','CAMPAIGN_DRAFTED','awaiting_approval',
  'ffffffff-ffff-4fff-8fff-ffffffffffff','Campaign draft awaiting Owner review.',
  jsonb_build_object('channel','instagram_reel','status','awaiting_owner_approval')
);
insert into public.agent_activity_logs(workspace_id,action_type,lead_id,description)
values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','LEAD_CREATED','dddddddd-dddd-4ddd-8ddd-dddddddddddd','Isolated migration test lead.');
insert into public.agent_activity_logs(workspace_id,action_type,status,lead_id,description,details)
values
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','CAMPAIGN_DRAFTED','awaiting_approval','dddddddd-dddd-4ddd-8ddd-dddddddddddd','Draft 1 awaiting Owner review.',jsonb_build_object('draft_version',1)),
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','CAMPAIGN_DRAFTED','awaiting_approval','eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee','Draft 1 awaiting Owner review.',jsonb_build_object('draft_version',1));
do $draft_dedupe$
begin
  insert into public.agent_activity_logs(workspace_id,action_type,status,lead_id,description,details)
  values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','CAMPAIGN_DRAFTED','awaiting_approval','dddddddd-dddd-4ddd-8ddd-dddddddddddd','Duplicate draft retry.',jsonb_build_object('draft_version',1));
  raise exception 'TEST_FAILED: duplicate draft activity was accepted.';
exception when unique_violation then
  null;
end;
$draft_dedupe$;

set role authenticated;
set request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
do $owner_read$
declare v_count integer;
begin
  select count(*) into v_count from public.marketing_leads;
  if v_count <> 2 then raise exception 'Owner RLS read failed: expected two leads, got %',v_count; end if;
  select count(*) into v_count from public.marketing_campaigns;
  if v_count <> 1 then raise exception 'Owner campaign draft RLS read failed: expected one campaign, got %',v_count; end if;
  if (select status from public.marketing_campaigns where id='ffffffff-ffff-4fff-8fff-ffffffffffff') <> 'awaiting_owner_approval' then raise exception 'Campaign draft was not kept in Owner review state.'; end if;
end;
$owner_read$;
select public.washdesk_owner_update_crm_lead_status(
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','dddddddd-dddd-4ddd-8ddd-dddddddddddd','Booked'
);
select public.washdesk_owner_opt_out_whatsapp(
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','+919900000001'
);
select public.washdesk_owner_review_crm_draft('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','dddddddd-dddd-4ddd-8ddd-dddddddddddd','approved','Reviewed by isolated test Owner');
select public.washdesk_owner_review_crm_draft('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee','rejected','Rejected by isolated test Owner');
do $owner_write$
declare v_status text; v_opt_in boolean; v_count integer;
begin
  select status,whatsapp_opt_in into v_status,v_opt_in from public.marketing_leads
    where id='dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  if v_status <> 'Booked' then raise exception 'Owner status RPC failed.'; end if;
  if v_opt_in is distinct from false then raise exception 'Owner opt-out RPC failed.'; end if;
  select count(*) into v_count from public.agent_activity_logs;
  if v_count <> 8 then raise exception 'Owner activity visibility failed: expected eight logs, got %',v_count; end if;
  if (select ai_draft_status from public.marketing_leads where id='dddddddd-dddd-4ddd-8ddd-dddddddddddd') <> 'approved' then raise exception 'Owner approval RPC failed.'; end if;
  if (select ai_draft_status from public.marketing_leads where id='eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee') <> 'rejected' then raise exception 'Owner rejection RPC failed.'; end if;
end;
$owner_write$;
reset role;

set role authenticated;
set request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
do $staff_read$
declare v_count integer;
begin
  select count(*) into v_count from public.marketing_leads;
  if v_count <> 0 then raise exception 'Staff unexpectedly read Owner CRM leads.'; end if;
  select count(*) into v_count from public.agent_activity_logs;
  if v_count <> 0 then raise exception 'Staff unexpectedly read Owner CRM activity.'; end if;
  select count(*) into v_count from public.marketing_campaigns;
  if v_count <> 0 then raise exception 'Staff unexpectedly read Owner campaign drafts.'; end if;
  if has_table_privilege(current_user,'public.pac_local_runner_pairs','SELECT') then
    raise exception 'Authenticated staff can read local runner token hashes.';
  end if;
end;
$staff_read$;
do $staff_write$
begin
  perform public.washdesk_owner_review_crm_draft(
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee','approved',null
  );
  raise exception 'Staff unexpectedly updated Owner CRM lead status.';
exception when others then
  if sqlerrm = 'Staff unexpectedly updated Owner CRM lead status.' then raise; end if;
  if sqlerrm <> 'Workspace Owner access is required.' then raise; end if;
end;
$staff_write$;
reset role;

select 'PASS: CRM migration applies in isolated PostgreSQL; Owner RLS/RPC works; staff access is denied; runner token hashes are private.' as result;
