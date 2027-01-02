-- Part 2: atomic Owner booking-device review and stale FCM-token rotation.
-- Additive only. Does not alter or reassign existing Owner, booking or finance rows.

create or replace function public.pac_owner_review_booking_device_access(
  p_workspace_id uuid,
  p_owner_auth_user_id uuid,
  p_auth_user_id uuid,
  p_approved boolean,
  p_can_decide_bookings boolean default false
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_workspace public.washdesk_workspaces%rowtype;
  v_member public.washdesk_workspace_members%rowtype;
  v_device public.pac_booking_devices%rowtype;
  v_active_staff integer;
  v_decision_staff integer;
begin
  if p_workspace_id is null or p_owner_auth_user_id is null or p_auth_user_id is null
     or p_approved is null or p_can_decide_bookings is null then
    return jsonb_build_object('ok',false,'error','INVALID_REQUEST','message','A required device review value is missing.');
  end if;
  if p_auth_user_id = p_owner_auth_user_id then
    return jsonb_build_object('ok',false,'error','OWNER_DEVICE_PROTECTED','message','The Owner device cannot be reviewed as a staff device.');
  end if;

  -- Same workspace-row lock as permanent-code joining; serializes concurrent approvals and enrolment.
  select * into v_workspace
  from public.washdesk_workspaces w
  where w.id = p_workspace_id and w.owner_auth_user_id = p_owner_auth_user_id
  for update;
  if not found then
    return jsonb_build_object('ok',false,'error','OWNER_REQUIRED','message','The authenticated Owner workspace could not be verified.');
  end if;

  select * into v_member
  from public.washdesk_workspace_members m
  where m.workspace_id = p_workspace_id and m.auth_user_id = p_auth_user_id
  for update;
  if not found or v_member.role <> 'member' then
    return jsonb_build_object('ok',false,'error','STAFF_MEMBER_REQUIRED','message','Only a registered staff member can be approved as a staff device.');
  end if;

  select * into v_device
  from public.pac_booking_devices d
  where d.workspace_id = p_workspace_id and d.auth_user_id = p_auth_user_id
  for update;
  if not found or v_device.status <> 'pending' then
    return jsonb_build_object('ok',false,'error','DEVICE_REQUEST_NOT_PENDING','message','This device request is no longer pending. Refresh the device list and try again.');
  end if;

  if not p_approved then
    update public.pac_booking_devices
    set status = 'rejected', can_decide_bookings = false,
        approved_by = p_owner_auth_user_id, approved_at = now(), revoked_at = null
    where workspace_id = p_workspace_id and auth_user_id = p_auth_user_id and status = 'pending';
    return jsonb_build_object('ok',true,'status','rejected','can_decide_bookings',false);
  end if;

  select count(*) into v_active_staff
  from public.pac_booking_devices d
  join public.washdesk_workspace_members m
    on m.workspace_id = d.workspace_id and m.auth_user_id = d.auth_user_id
  where d.workspace_id = p_workspace_id and d.status = 'active'
    and d.auth_user_id <> p_owner_auth_user_id and m.role = 'member';
  if v_active_staff >= 4 then
    return jsonb_build_object('ok',false,'error','DEVICE_LIMIT','message','The four authorised staff-device limit has been reached. Revoke an old staff device first.');
  end if;

  if p_can_decide_bookings then
    if v_device.device_kind <> 'desktop' then
      return jsonb_build_object('ok',false,'error','MANAGER_DESKTOP_REQUIRED','message','Accept/Reject permission can only be granted to the Manager Laptop.');
    end if;
    select count(*) into v_decision_staff
    from public.pac_booking_devices d
    join public.washdesk_workspace_members m
      on m.workspace_id = d.workspace_id and m.auth_user_id = d.auth_user_id
    where d.workspace_id = p_workspace_id and d.status = 'active'
      and d.can_decide_bookings = true
      and d.auth_user_id <> p_owner_auth_user_id
      and d.auth_user_id <> p_auth_user_id
      and m.role = 'member';
    if v_decision_staff >= 1 then
      return jsonb_build_object('ok',false,'error','MANAGER_DEVICE_LIMIT','message','Only one additional Manager Laptop can receive Accept/Reject permission.');
    end if;
  end if;

  update public.pac_booking_devices
  set status = 'active', can_decide_bookings = p_can_decide_bookings,
      approved_at = now(), approved_by = p_owner_auth_user_id, revoked_at = null
  where workspace_id = p_workspace_id and auth_user_id = p_auth_user_id and status = 'pending';

  return jsonb_build_object('ok',true,'status','active','can_decide_bookings',p_can_decide_bookings);
end;
$function$;

revoke all on function public.pac_owner_review_booking_device_access(uuid,uuid,uuid,boolean,boolean) from public, anon, authenticated;
grant execute on function public.pac_owner_review_booking_device_access(uuid,uuid,uuid,boolean,boolean) to service_role;

create or replace function public.pac_register_booking_push_token(
  p_workspace_id uuid,
  p_auth_user_id uuid,
  p_token text,
  p_platform text default 'android'
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_workspace public.washdesk_workspaces%rowtype;
  v_authorised boolean;
  v_revoked integer;
begin
  if p_workspace_id is null or p_auth_user_id is null
     or coalesce(length(btrim(p_token)),0) < 40
     or length(p_token) > 4096
     or coalesce(p_platform,'') <> 'android' then
    return jsonb_build_object('ok',false,'error','INVALID_TOKEN','message','A valid Android FCM registration token is required.');
  end if;

  select * into v_workspace
  from public.washdesk_workspaces w
  where w.id = p_workspace_id
  for update;
  if not found then
    return jsonb_build_object('ok',false,'error','WORKSPACE_NOT_FOUND','message','The booking workspace could not be verified.');
  end if;

  select (v_workspace.owner_auth_user_id = p_auth_user_id) or exists (
    select 1
    from public.pac_booking_devices d
    join public.washdesk_workspace_members m
      on m.workspace_id = d.workspace_id and m.auth_user_id = d.auth_user_id
    where d.workspace_id = p_workspace_id and d.auth_user_id = p_auth_user_id
      and d.status = 'active' and m.role = 'member'
  ) into v_authorised;
  if not coalesce(v_authorised,false) then
    return jsonb_build_object('ok',false,'error','DEVICE_NOT_AUTHORISED','message','Only the Owner or an authorised staff device can register for booking push.');
  end if;

  -- Same workspace lock serializes token updates; stale tokens are revoked before the new token is active.
  update public.pac_booking_push_tokens
  set revoked_at = now()
  where workspace_id = p_workspace_id and auth_user_id = p_auth_user_id
    and platform = p_platform and revoked_at is null and token <> p_token;
  get diagnostics v_revoked = row_count;

  insert into public.pac_booking_push_tokens(workspace_id,auth_user_id,token,platform,last_seen_at,revoked_at)
  values (p_workspace_id,p_auth_user_id,p_token,p_platform,now(),null)
  on conflict (token) do update set
    workspace_id = excluded.workspace_id,
    auth_user_id = excluded.auth_user_id,
    platform = excluded.platform,
    last_seen_at = now(),
    revoked_at = null;

  return jsonb_build_object('ok',true,'registered',true,'platform',p_platform,'previous_tokens_revoked',v_revoked);
end;
$function$;

revoke all on function public.pac_register_booking_push_token(uuid,uuid,text,text) from public, anon, authenticated;
grant execute on function public.pac_register_booking_push_token(uuid,uuid,text,text) to service_role;

comment on function public.pac_owner_review_booking_device_access(uuid,uuid,uuid,boolean,boolean) is
  'Server-only atomic Owner review of pending staff devices; the workspace row lock enforces Owner plus four staff-device ceiling across approvals and permanent-code enrolment.';
comment on function public.pac_register_booking_push_token(uuid,uuid,text,text) is
  'Server-only FCM token registration; revokes stale tokens for this authorized account in the same transaction.';
