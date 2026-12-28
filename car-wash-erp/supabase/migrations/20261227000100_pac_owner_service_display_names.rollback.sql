-- PRIME AUTO CARE - SERVICE DISPLAY-NAME ROLLBACK
-- Use only if the forward rename has been applied and rollback is required.
-- The separate Superbike record is retained (never hard-deleted) and returned to inactive/quote-required state.
-- Replace the SHA-256 placeholder with the VERIFIED backup used for this change.
-- Rollback is rename-only, ID-specific and does not merge the two Water-Only Wash rows.

begin;

-- Release gate: must pass before temporary tables or business-data updates.
-- Set these session-scoped GUCs only after the matching evidence has been reviewed.
do $release_gate$
declare
  v_backup_sha text := current_setting('app.pac_verified_backup_sha256', true);
  v_staging_sha text := current_setting('app.pac_staging_validation_sha256', true);
  v_restore_verified text := current_setting('app.pac_backup_restore_verified', true);
  v_owner_approval text := current_setting('app.pac_owner_approval_reference', true);
begin
  if coalesce(v_backup_sha, '') !~ '^[A-Fa-f0-9]{64}

create temporary table pac_service_display_name_rollback (
  service_id text primary key,
  old_name text not null,
  new_name text not null
) on commit drop;

insert into pac_service_display_name_rollback(service_id,old_name,new_name) values
('d2zccg4gzuke','REGULAR AUTO RICKSHAW WASH','Auto Rickshaw – Standard Wash'),
('emqsu6ogagr3','OUTER AUTO RICKSHAW HALF','Auto Rickshaw – Exterior Half Wash'),
('ojqfowdfk8ko','Auto rickshaw sit and cover','Auto Rickshaw – Seat & Cover Cleaning'),
('p367d9ry7wi1','AUTO RICKSHAW WC','Open-Body Auto Rickshaw Wash'),
('h9kyy31m544e','REGULAR WASH 5 SEATER','5-Seater Car – Regular Wash'),
('ti1zixjnbxhj','REGULAR BIG CAR','SUV / 7-Seater – Regular Wash'),
('bbt54u7bnamq','FOAM WASH SMALL CAR','5-Seater Car – Foam Wash'),
('svcdd1b23bc7','FOAM WASH BIG CAR','SUV / 7-Seater – Foam Wash'),
('yw5gpf71pn9q','WAX AND SHINE SMALL CAR','5-Seater Car – Wax & Shine'),
('svccbc1cffff','WAX AND SHINE BIG CAR','SUV / 7-Seater – Wax & Shine'),
('qm32g7riy0mt','OUTER WASHING CAR','Car – Exterior Wash'),
('5ehtnrz80tp6','WASH AND SHINE BIG CAR','SUV / 7-Seater – Wash & Shine'),
('6tjr2pa0vuaz','Full car wash','Complete Car Wash'),
('2o1hlf25xvru','WATER WASH ONLY','Water-Only Wash'),
('8pp3mti6wr0e','WATER WASH ONLY','Water-Only Wash'),
('kt8vnwfou50l','REGULAR TWO WHEELER','Standard Motorcycle – Regular Wash'),
('drwmo2ijdwg1','ROYAL ENFIELD','Royal Enfield – Special Care Wash'),
('62rrds2n0s1c','REGULAR 3 WHEELER TEMPO','3-Wheeler Tempo – Regular Wash'),
('b9jdyzyg1txe','REGULAR FOUR WHEELER TEMPO','4-Wheeler Tempo – Regular Wash'),
('a5oup2ksrq6g','INTERIOR CLEANING','Interior Cleaning'),
('vbidg89itv5s','ENGINE ROOM CLEANING','Engine Bay Cleaning'),
('axjyek5y85k8','CUTTER POLISH PREMIUM SERVICE','Premium Cutting & Polishing'),
('v06apihl13d2','Cover washing','Car Cover – Water Wash'),
('vy3r4ldx839t','DIESEL WASH PLUS REGULAR WASHING','Diesel Pre-Treatment & Regular Wash'),
('mh96zox228d8','FLOOR MATE TRAY TYPE','Floor Mat Supply - Tray Type');

do $guard$
declare
  v_owner uuid;
  v_count integer;
begin
  select owner_auth_user_id into v_owner from public.washdesk_workspaces where singleton_key = true;
  if v_owner is null then raise exception 'STOP: Owner workspace is not configured.'; end if;

  select count(*) into v_count
  from pg_temp.pac_service_display_name_rollback m
  join public.washdesk_sync ws on ws.user_id = v_owner
  join lateral jsonb_array_elements(ws.payload->'services') svc
    on svc->>'id' = m.service_id
  where svc->>'name' = m.new_name;

  if v_count <> 25 then
    raise exception 'STOP: rollback requires all 25 service IDs to still have their approved new names; found %.',v_count;
  end if;
end
$guard$;

update public.washdesk_sync ws
set payload = jsonb_set(
  ws.payload,
  '{services}',
  (
    select jsonb_agg(
      case
        when m.service_id is not null
          then jsonb_set(item.svc,'{name}',to_jsonb(m.old_name),true)
        else item.svc
      end
      order by item.ordinality
    )
    from jsonb_array_elements(ws.payload->'services') with ordinality as item(svc,ordinality)
    left join pg_temp.pac_service_display_name_rollback m
      on m.service_id = item.svc->>'id'
  ),
  true
),
updated_at = now()
where ws.user_id = (
  select owner_auth_user_id from public.washdesk_workspaces where singleton_key = true
);

-- Keep all seven newly introduced catalogue entries for audit/history
-- safety, but disable public booking and automatic billing after a rollback.
-- Their owner-configured pricing, product details, descriptions and history
-- are deliberately retained; this is a disable-only action, not a deletion.
update public.washdesk_sync ws
set payload=jsonb_set(
  ws.payload,'{services}',
  (select jsonb_agg(
      case when item.svc->>'id' in (
        'pac_sbk_spcl_care_v1',
        'pac_bodywork_denting_v1',
        'pac_bodywork_painting_v1',
        'pac_bodywork_colour_v1',
        'pac_oil_supply_v1',
        'pac_coolant_supply_v1',
        'pac_extra_services_supplies_v1'
      )
        then jsonb_set(jsonb_set(jsonb_set(item.svc,'{active}','false'::jsonb,true),'{quoteRequired}','true'::jsonb,true),'{publicBookingEnabled}','false'::jsonb,true)
        else item.svc end
      order by item.ordinality)
   from jsonb_array_elements(ws.payload->'services') with ordinality item(svc,ordinality)),
  true),
  updated_at=now()
where ws.user_id=(select owner_auth_user_id from public.washdesk_workspaces where singleton_key=true)
  and exists (
    select 1 from jsonb_array_elements(ws.payload->'services') svc
    where svc->>'id' in (
      'pac_sbk_spcl_care_v1',
      'pac_bodywork_denting_v1',
      'pac_bodywork_painting_v1',
      'pac_bodywork_colour_v1',
      'pac_oil_supply_v1',
      'pac_coolant_supply_v1',
      'pac_extra_services_supplies_v1'
    )
  );

commit;
 then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: verified Owner Cloud Backup SHA-256 is missing or invalid.';
  end if;
  if coalesce(v_staging_sha, '') !~ '^[A-Fa-f0-9]{64}

create temporary table pac_service_display_name_rollback (
  service_id text primary key,
  old_name text not null,
  new_name text not null
) on commit drop;

insert into pac_service_display_name_rollback(service_id,old_name,new_name) values
('d2zccg4gzuke','REGULAR AUTO RICKSHAW WASH','Auto Rickshaw – Standard Wash'),
('emqsu6ogagr3','OUTER AUTO RICKSHAW HALF','Auto Rickshaw – Exterior Half Wash'),
('ojqfowdfk8ko','Auto rickshaw sit and cover','Auto Rickshaw – Seat & Cover Cleaning'),
('p367d9ry7wi1','AUTO RICKSHAW WC','Open-Body Auto Rickshaw Wash'),
('h9kyy31m544e','REGULAR WASH 5 SEATER','5-Seater Car – Regular Wash'),
('ti1zixjnbxhj','REGULAR BIG CAR','SUV / 7-Seater – Regular Wash'),
('bbt54u7bnamq','FOAM WASH SMALL CAR','5-Seater Car – Foam Wash'),
('svcdd1b23bc7','FOAM WASH BIG CAR','SUV / 7-Seater – Foam Wash'),
('yw5gpf71pn9q','WAX AND SHINE SMALL CAR','5-Seater Car – Wax & Shine'),
('svccbc1cffff','WAX AND SHINE BIG CAR','SUV / 7-Seater – Wax & Shine'),
('qm32g7riy0mt','OUTER WASHING CAR','Car – Exterior Wash'),
('5ehtnrz80tp6','WASH AND SHINE BIG CAR','SUV / 7-Seater – Wash & Shine'),
('6tjr2pa0vuaz','Full car wash','Complete Car Wash'),
('2o1hlf25xvru','WATER WASH ONLY','Water-Only Wash'),
('8pp3mti6wr0e','WATER WASH ONLY','Water-Only Wash'),
('kt8vnwfou50l','REGULAR TWO WHEELER','Standard Motorcycle – Regular Wash'),
('drwmo2ijdwg1','ROYAL ENFIELD','Royal Enfield – Special Care Wash'),
('62rrds2n0s1c','REGULAR 3 WHEELER TEMPO','3-Wheeler Tempo – Regular Wash'),
('b9jdyzyg1txe','REGULAR FOUR WHEELER TEMPO','4-Wheeler Tempo – Regular Wash'),
('a5oup2ksrq6g','INTERIOR CLEANING','Interior Cleaning'),
('vbidg89itv5s','ENGINE ROOM CLEANING','Engine Bay Cleaning'),
('axjyek5y85k8','CUTTER POLISH PREMIUM SERVICE','Premium Cutting & Polishing'),
('v06apihl13d2','Cover washing','Car Cover – Water Wash'),
('vy3r4ldx839t','DIESEL WASH PLUS REGULAR WASHING','Diesel Pre-Treatment & Regular Wash'),
('mh96zox228d8','FLOOR MATE TRAY TYPE','Floor Mat Supply - Tray Type');

do $guard$
declare
  v_owner uuid;
  v_count integer;
begin
  select owner_auth_user_id into v_owner from public.washdesk_workspaces where singleton_key = true;
  if v_owner is null then raise exception 'STOP: Owner workspace is not configured.'; end if;

  select count(*) into v_count
  from pg_temp.pac_service_display_name_rollback m
  join public.washdesk_sync ws on ws.user_id = v_owner
  join lateral jsonb_array_elements(ws.payload->'services') svc
    on svc->>'id' = m.service_id
  where svc->>'name' = m.new_name;

  if v_count <> 25 then
    raise exception 'STOP: rollback requires all 25 service IDs to still have their approved new names; found %.',v_count;
  end if;
end
$guard$;

update public.washdesk_sync ws
set payload = jsonb_set(
  ws.payload,
  '{services}',
  (
    select jsonb_agg(
      case
        when m.service_id is not null
          then jsonb_set(item.svc,'{name}',to_jsonb(m.old_name),true)
        else item.svc
      end
      order by item.ordinality
    )
    from jsonb_array_elements(ws.payload->'services') with ordinality as item(svc,ordinality)
    left join pg_temp.pac_service_display_name_rollback m
      on m.service_id = item.svc->>'id'
  ),
  true
),
updated_at = now()
where ws.user_id = (
  select owner_auth_user_id from public.washdesk_workspaces where singleton_key = true
);

-- Keep all seven newly introduced catalogue entries for audit/history
-- safety, but disable public booking and automatic billing after a rollback.
-- Their owner-configured pricing, product details, descriptions and history
-- are deliberately retained; this is a disable-only action, not a deletion.
update public.washdesk_sync ws
set payload=jsonb_set(
  ws.payload,'{services}',
  (select jsonb_agg(
      case when item.svc->>'id' in (
        'pac_sbk_spcl_care_v1',
        'pac_bodywork_denting_v1',
        'pac_bodywork_painting_v1',
        'pac_bodywork_colour_v1',
        'pac_oil_supply_v1',
        'pac_coolant_supply_v1',
        'pac_extra_services_supplies_v1'
      )
        then jsonb_set(jsonb_set(jsonb_set(item.svc,'{active}','false'::jsonb,true),'{quoteRequired}','true'::jsonb,true),'{publicBookingEnabled}','false'::jsonb,true)
        else item.svc end
      order by item.ordinality)
   from jsonb_array_elements(ws.payload->'services') with ordinality item(svc,ordinality)),
  true),
  updated_at=now()
where ws.user_id=(select owner_auth_user_id from public.washdesk_workspaces where singleton_key=true)
  and exists (
    select 1 from jsonb_array_elements(ws.payload->'services') svc
    where svc->>'id' in (
      'pac_sbk_spcl_care_v1',
      'pac_bodywork_denting_v1',
      'pac_bodywork_painting_v1',
      'pac_bodywork_colour_v1',
      'pac_oil_supply_v1',
      'pac_coolant_supply_v1',
      'pac_extra_services_supplies_v1'
    )
  );

commit;
 then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: isolated staging validation SHA-256 is missing or invalid.';
  end if;
  if upper(coalesce(v_restore_verified, '')) <> 'YES' then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: isolated backup restore rehearsal is not verified.';
  end if;
  if upper(coalesce(current_setting('app.pac_owner_approved_service_catalogue_rollback', true), '')) <> 'APPROVED' then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: explicit Owner approval for this service catalogue change is missing.';
  end if;
  if length(btrim(coalesce(v_owner_approval, ''))) < 8
     or upper(btrim(v_owner_approval)) in ('REQUIRED', 'PENDING', 'NOT APPROVED') then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: explicit Owner approval reference is missing.';
  end if;
end
$release_gate$;



create temporary table pac_service_display_name_rollback (
  service_id text primary key,
  old_name text not null,
  new_name text not null
) on commit drop;

insert into pac_service_display_name_rollback(service_id,old_name,new_name) values
('d2zccg4gzuke','REGULAR AUTO RICKSHAW WASH','Auto Rickshaw – Standard Wash'),
('emqsu6ogagr3','OUTER AUTO RICKSHAW HALF','Auto Rickshaw – Exterior Half Wash'),
('ojqfowdfk8ko','Auto rickshaw sit and cover','Auto Rickshaw – Seat & Cover Cleaning'),
('p367d9ry7wi1','AUTO RICKSHAW WC','Open-Body Auto Rickshaw Wash'),
('h9kyy31m544e','REGULAR WASH 5 SEATER','5-Seater Car – Regular Wash'),
('ti1zixjnbxhj','REGULAR BIG CAR','SUV / 7-Seater – Regular Wash'),
('bbt54u7bnamq','FOAM WASH SMALL CAR','5-Seater Car – Foam Wash'),
('svcdd1b23bc7','FOAM WASH BIG CAR','SUV / 7-Seater – Foam Wash'),
('yw5gpf71pn9q','WAX AND SHINE SMALL CAR','5-Seater Car – Wax & Shine'),
('svccbc1cffff','WAX AND SHINE BIG CAR','SUV / 7-Seater – Wax & Shine'),
('qm32g7riy0mt','OUTER WASHING CAR','Car – Exterior Wash'),
('5ehtnrz80tp6','WASH AND SHINE BIG CAR','SUV / 7-Seater – Wash & Shine'),
('6tjr2pa0vuaz','Full car wash','Complete Car Wash'),
('2o1hlf25xvru','WATER WASH ONLY','Water-Only Wash'),
('8pp3mti6wr0e','WATER WASH ONLY','Water-Only Wash'),
('kt8vnwfou50l','REGULAR TWO WHEELER','Standard Motorcycle – Regular Wash'),
('drwmo2ijdwg1','ROYAL ENFIELD','Royal Enfield – Special Care Wash'),
('62rrds2n0s1c','REGULAR 3 WHEELER TEMPO','3-Wheeler Tempo – Regular Wash'),
('b9jdyzyg1txe','REGULAR FOUR WHEELER TEMPO','4-Wheeler Tempo – Regular Wash'),
('a5oup2ksrq6g','INTERIOR CLEANING','Interior Cleaning'),
('vbidg89itv5s','ENGINE ROOM CLEANING','Engine Bay Cleaning'),
('axjyek5y85k8','CUTTER POLISH PREMIUM SERVICE','Premium Cutting & Polishing'),
('v06apihl13d2','Cover washing','Car Cover – Water Wash'),
('vy3r4ldx839t','DIESEL WASH PLUS REGULAR WASHING','Diesel Pre-Treatment & Regular Wash'),
('mh96zox228d8','FLOOR MATE TRAY TYPE','Floor Mat Supply - Tray Type');

do $guard$
declare
  v_owner uuid;
  v_count integer;
begin
  select owner_auth_user_id into v_owner from public.washdesk_workspaces where singleton_key = true;
  if v_owner is null then raise exception 'STOP: Owner workspace is not configured.'; end if;

  select count(*) into v_count
  from pg_temp.pac_service_display_name_rollback m
  join public.washdesk_sync ws on ws.user_id = v_owner
  join lateral jsonb_array_elements(ws.payload->'services') svc
    on svc->>'id' = m.service_id
  where svc->>'name' = m.new_name;

  if v_count <> 25 then
    raise exception 'STOP: rollback requires all 25 service IDs to still have their approved new names; found %.',v_count;
  end if;
end
$guard$;

update public.washdesk_sync ws
set payload = jsonb_set(
  ws.payload,
  '{services}',
  (
    select jsonb_agg(
      case
        when m.service_id is not null
          then jsonb_set(item.svc,'{name}',to_jsonb(m.old_name),true)
        else item.svc
      end
      order by item.ordinality
    )
    from jsonb_array_elements(ws.payload->'services') with ordinality as item(svc,ordinality)
    left join pg_temp.pac_service_display_name_rollback m
      on m.service_id = item.svc->>'id'
  ),
  true
),
updated_at = now()
where ws.user_id = (
  select owner_auth_user_id from public.washdesk_workspaces where singleton_key = true
);

-- Keep all seven newly introduced catalogue entries for audit/history
-- safety, but disable public booking and automatic billing after a rollback.
-- Their owner-configured pricing, product details, descriptions and history
-- are deliberately retained; this is a disable-only action, not a deletion.
update public.washdesk_sync ws
set payload=jsonb_set(
  ws.payload,'{services}',
  (select jsonb_agg(
      case when item.svc->>'id' in (
        'pac_sbk_spcl_care_v1',
        'pac_bodywork_denting_v1',
        'pac_bodywork_painting_v1',
        'pac_bodywork_colour_v1',
        'pac_oil_supply_v1',
        'pac_coolant_supply_v1',
        'pac_extra_services_supplies_v1'
      )
        then jsonb_set(jsonb_set(jsonb_set(item.svc,'{active}','false'::jsonb,true),'{quoteRequired}','true'::jsonb,true),'{publicBookingEnabled}','false'::jsonb,true)
        else item.svc end
      order by item.ordinality)
   from jsonb_array_elements(ws.payload->'services') with ordinality item(svc,ordinality)),
  true),
  updated_at=now()
where ws.user_id=(select owner_auth_user_id from public.washdesk_workspaces where singleton_key=true)
  and exists (
    select 1 from jsonb_array_elements(ws.payload->'services') svc
    where svc->>'id' in (
      'pac_sbk_spcl_care_v1',
      'pac_bodywork_denting_v1',
      'pac_bodywork_painting_v1',
      'pac_bodywork_colour_v1',
      'pac_oil_supply_v1',
      'pac_coolant_supply_v1',
      'pac_extra_services_supplies_v1'
    )
  );

commit;
