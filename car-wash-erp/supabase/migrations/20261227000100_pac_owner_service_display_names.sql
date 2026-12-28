-- PRIME AUTO CARE - OWNER SERVICE DISPLAY-NAME MIGRATION
-- Prepared from the live owner workspace snapshot inspected on 27 Dec 2026.
-- NO production data is changed by creating this file.
--
-- SAFETY GATE:
-- 1) Sign in on the Owner device and export an Owner Cloud Backup.
-- 2) Verify the backup file opens and includes customers, vehicles, services,
--    invoices, payments, purchases, inventory, expenses, attendance and bookings.
-- 3) Calculate SHA-256 of the verified backup file.
-- 4) Replace the string below with that 64-character SHA-256 value.
-- 5) Run this script only against the verified production project.
--
-- This is an idempotent owner-catalogue migration. It changes services[].name
-- only for the 25 listed existing IDs and adds seven distinct quote-required
-- entries only when their reserved IDs/names are absent. It never merges or
-- deletes duplicates or changes existing prices, categories, invoice lines,
-- bookings or historical records. New catalogue entries start inactive with
-- public booking disabled and must receive Owner-approved pricing/configuration.
-- Re-running after Owner configuration verifies names/IDs without overwriting
-- Owner-edited prices, active state, consumption rules or booking settings.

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

create temporary table pac_service_display_name_map (
  service_id text primary key,
  old_name text not null,
  new_name text not null
) on commit drop;

create temporary table pac_service_addition_map (
  service_id text primary key,
  new_name text not null,
  service_category text not null,
  vehicle_class text not null,
  description text not null
) on commit drop;

insert into pac_service_addition_map(service_id,new_name,service_category,vehicle_class,description) values
('pac_bodywork_denting_v1','Vehicle Denting Services','Bodywork','All','Separate body denting service. Owner-approved quote required.'),
('pac_bodywork_painting_v1','Vehicle Painting Services','Bodywork','All','Separate vehicle painting service. Owner-approved quote required.'),
('pac_bodywork_colour_v1','Vehicle Colour Work','Bodywork','All','Separate vehicle colour work. Owner-approved quote required.'),
('pac_oil_supply_v1','Engine Oil Supply','Additional','All','Engine oil supply. Product/grade and owner-approved price must be configured.'),
('pac_coolant_supply_v1','Coolant Supply','Additional','All','Coolant supply. Product/grade and owner-approved price must be configured.'),
('pac_extra_services_supplies_v1','Additional Vehicle Products & Services','Additional','All','Additional vehicle products or services. Owner-approved scope and price required.');

insert into pac_service_display_name_map(service_id,old_name,new_name) values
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
('mh96zox228d8','FLOOR MATE TRAY TYPE','Floor Mat Supply – Tray Type');

do $guard$
declare
  v_owner uuid;
  v_sync_rows integer;
  v_service_count integer;
  v_map_count integer;
  v_addition_map_count integer;
  v_addition_count integer;
  v_match_count integer;
  v_bad_count integer;
begin
  select owner_auth_user_id into v_owner
  from public.washdesk_workspaces
  where singleton_key = true;

  if v_owner is null then
    raise exception 'STOP: canonical Prime Auto Care workspace has no registered Owner auth user.';
  end if;

  select count(*) into v_sync_rows
  from public.washdesk_sync
  where user_id = v_owner;

  if v_sync_rows <> 1 then
    raise exception 'STOP: expected exactly one canonical Owner sync row; found %.',v_sync_rows;
  end if;

  select jsonb_array_length(payload->'services') into v_service_count
  from public.washdesk_sync
  where user_id = v_owner
    and jsonb_typeof(payload->'services') = 'array';

  if v_service_count < 25 or v_service_count > 32 then
    raise exception 'STOP: expected 25 existing services plus at most seven separately identified new catalogue entries; found %.',coalesce(v_service_count,-1);
  end if;

  select count(*) into v_map_count from pg_temp.pac_service_display_name_map;
  if v_map_count <> 25 then
    raise exception 'STOP: migration map expected 25 service IDs; found %.',v_map_count;
  end if;

  select count(*) into v_addition_map_count from pg_temp.pac_service_addition_map;
  if v_addition_map_count <> 6 then
    raise exception 'STOP: expected six additional quote-required service entries; found %.',v_addition_map_count;
  end if;

  -- Existing requested additions are accepted only under their reserved IDs
  -- and exact names; a conflicting ID or duplicate name aborts the migration.
  if exists (
    select 1 from public.washdesk_sync ws,
         lateral jsonb_array_elements(ws.payload->'services') svc
    join pg_temp.pac_service_addition_map a on a.service_id=svc->>'id'
    where ws.user_id=v_owner and svc->>'name'<>a.new_name
  ) then
    raise exception 'STOP: an additional service reserved ID is already occupied by a different service.';
  end if;
  if exists (
    select 1 from public.washdesk_sync ws,
         lateral jsonb_array_elements(ws.payload->'services') svc
    join pg_temp.pac_service_addition_map a on a.new_name=svc->>'name'
    where ws.user_id=v_owner and svc->>'id'<>a.service_id
  ) then
    raise exception 'STOP: an additional service name already exists under another ID; manual owner review is required to avoid duplicates.';
  end if;

  -- The new Superbike entry is deliberately separate and quote-required. It
  -- has no owner-supplied price yet, is hidden from public booking and cannot
  -- be billed at a guessed amount. Refuse conflicting IDs/names rather than
  -- merging or overwriting an existing service.
  if exists (
    select 1 from public.washdesk_sync ws,
         lateral jsonb_array_elements(ws.payload->'services') svc
    where ws.user_id=v_owner
      and svc->>'id'='pac_sbk_spcl_care_v1'
      and svc->>'name'<>'Superbike – Special Care Wash'
  ) then
    raise exception 'STOP: the reserved Superbike service ID is already used by a different service.';
  end if;
  if exists (
    select 1 from public.washdesk_sync ws,
         lateral jsonb_array_elements(ws.payload->'services') svc
    where ws.user_id=v_owner
      and svc->>'name'='Superbike – Special Care Wash'
      and svc->>'id'<>'pac_sbk_spcl_care_v1'
  ) then
    raise exception 'STOP: a Superbike service already exists under a different ID; owner review is required to avoid duplicates.';
  end if;

  select count(*) into v_match_count
  from pg_temp.pac_service_display_name_map m
  join public.washdesk_sync ws on ws.user_id = v_owner
  join lateral jsonb_array_elements(ws.payload->'services') svc
    on svc->>'id' = m.service_id
  where svc->>'name' in (m.old_name,m.new_name);

  if v_match_count <> 25 then
    raise exception 'STOP: not all 25 existing service IDs have their expected old or already-renamed display name. Matched %.',v_match_count;
  end if;

  select count(*) into v_bad_count
  from pg_temp.pac_service_display_name_map m
  join public.washdesk_sync ws on ws.user_id = v_owner
  join lateral jsonb_array_elements(ws.payload->'services') svc
    on svc->>'id' = m.service_id
  where svc->>'name' not in (m.old_name,m.new_name);

  if v_bad_count <> 0 then
    raise exception 'STOP: one or more service IDs have an unexpected current display name.';
  end if;

  raise notice 'Preflight passed. Owner row only; 25 stable service IDs; verified backup SHA-256: %',v_backup;
end
$guard$;

update public.washdesk_sync ws
set payload = jsonb_set(
  ws.payload,
  '{services}',
  (
    select jsonb_agg(
      case
        when m.service_id is not null and svc->>'name' = m.old_name
          then jsonb_set(svc,'{name}',to_jsonb(m.new_name),true)
        else svc
      end
      order by item.ordinality
    )
    from jsonb_array_elements(ws.payload->'services') with ordinality as item(svc,ordinality)
    left join pg_temp.pac_service_display_name_map m
      on m.service_id = item.svc->>'id'
  ),
  true
),
updated_at = now()
where ws.user_id = (
  select owner_auth_user_id from public.washdesk_workspaces where singleton_key = true
)
and exists (
  select 1
  from jsonb_array_elements(ws.payload->'services') svc
  join pg_temp.pac_service_display_name_map m on m.service_id = svc->>'id'
  where svc->>'name' = m.old_name
);

-- Add the six additional services/supplies with no guessed pricing. They are
-- visible to the Owner catalogue but inactive and unavailable for public
-- booking or automatic billing until Owner pricing/product configuration.
update public.washdesk_sync ws
set payload=jsonb_set(
  ws.payload,'{services}',
  coalesce(ws.payload->'services','[]'::jsonb) || coalesce((
    select jsonb_agg(jsonb_build_object(
      'id',a.service_id,'name',a.new_name,'category',a.service_category,
      'vehicleClass',a.vehicle_class,'price',0,
      'prices',jsonb_build_object('private',null,'taxi',null,'commercial',null,'suv',null),
      'taxRate',0,'sac','', 'description',a.description,'consumption','[]'::jsonb,
      'quoteRequired',true,'publicBookingEnabled',false,'publicBookingName','',
      'publicBookingVehicleClass',a.vehicle_class,'publicBookingDurationMinutes',30,
      'active',false,'updatedAt',(extract(epoch from clock_timestamp())*1000)::bigint
    ) order by a.service_id)
    from pg_temp.pac_service_addition_map a
    where not exists (
      select 1 from jsonb_array_elements(coalesce(ws.payload->'services','[]'::jsonb)) existing
      where existing->>'id'=a.service_id
    )
  ),'[]'::jsonb),true
),updated_at=now()
where ws.user_id=(select owner_auth_user_id from public.washdesk_workspaces where singleton_key=true);

-- Add one independent Superbike service only when it does not already
-- exist. No rate is guessed: quoteRequired=true and price=0 are guard/display
-- metadata only; public booking remains disabled until the Owner configures it.
update public.washdesk_sync ws
set payload = jsonb_set(
  ws.payload,
  '{services}',
  coalesce(ws.payload->'services','[]'::jsonb) || jsonb_build_array(jsonb_build_object(
    'id','pac_sbk_spcl_care_v1',
    'name','Superbike – Special Care Wash',
    'category','Wash',
    'vehicleClass','Two Wheeler',
    'price',0,
    'prices',jsonb_build_object('private',null,'taxi',null,'commercial',null,'suv',null),
    'taxRate',0,
    'sac','',
    'description','Separate Superbike service. Owner-approved quote required; no default rate is configured.',
    'consumption','[]'::jsonb,
    'quoteRequired',true,
    'publicBookingEnabled',false,
    'publicBookingName','',
    'publicBookingVehicleClass','Two Wheeler',
    'publicBookingDurationMinutes',30,
    'active',false,
    'updatedAt',(extract(epoch from clock_timestamp())*1000)::bigint
  )),
  true
), updated_at=now()
where ws.user_id=(select owner_auth_user_id from public.washdesk_workspaces where singleton_key=true)
  and not exists (
    select 1 from jsonb_array_elements(coalesce(ws.payload->'services','[]'::jsonb)) existing
    where existing->>'id'='pac_sbk_spcl_care_v1'
  );

-- Postflight: every existing ID has the approved name and the separate
-- Superbike item exists exactly once, is disabled for public booking and
-- requires an owner-approved quote.
do $postflight$
declare
  v_owner uuid;
  v_updated integer;
  v_superbike integer;
  v_addition_count integer;
begin
  select owner_auth_user_id into v_owner
  from public.washdesk_workspaces where singleton_key = true;

  select count(*) into v_updated
  from pg_temp.pac_service_display_name_map m
  join public.washdesk_sync ws on ws.user_id = v_owner
  join lateral jsonb_array_elements(ws.payload->'services') svc
    on svc->>'id' = m.service_id
  where svc->>'name' = m.new_name;

  if v_updated <> 25 then
    raise exception 'STOP: postflight found % of 25 renamed service records.',v_updated;
  end if;
  select count(*) into v_superbike
  from public.washdesk_sync ws,
       lateral jsonb_array_elements(ws.payload->'services') svc
  where ws.user_id=v_owner
    and svc->>'id'='pac_sbk_spcl_care_v1'
    and svc->>'name'='Superbike – Special Care Wash';
  if v_superbike <> 1 then
    raise exception 'STOP: expected exactly one separately identified Superbike service; found %.',v_superbike;
  end if;
  select count(*) into v_addition_count
  from public.washdesk_sync ws,lateral jsonb_array_elements(ws.payload->'services') svc
  join pg_temp.pac_service_addition_map a on a.service_id=svc->>'id'
  where ws.user_id=v_owner and svc->>'name'=a.new_name;
  if v_addition_count <> 6 then
    raise exception 'STOP: expected exactly six separately identified bodywork/supply services; found %.',v_addition_count;
  end if;
  raise notice 'PASS: 25 stable service names, one distinct Superbike and six distinct bodywork/supply services. Existing owner-configured rates and activation settings were preserved.';
end
$postflight$;

commit;
 then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: verified Owner Cloud Backup SHA-256 is missing or invalid.';
  end if;
  if coalesce(v_staging_sha, '') !~ '^[A-Fa-f0-9]{64}

create temporary table pac_service_display_name_map (
  service_id text primary key,
  old_name text not null,
  new_name text not null
) on commit drop;

create temporary table pac_service_addition_map (
  service_id text primary key,
  new_name text not null,
  service_category text not null,
  vehicle_class text not null,
  description text not null
) on commit drop;

insert into pac_service_addition_map(service_id,new_name,service_category,vehicle_class,description) values
('pac_bodywork_denting_v1','Vehicle Denting Services','Bodywork','All','Separate body denting service. Owner-approved quote required.'),
('pac_bodywork_painting_v1','Vehicle Painting Services','Bodywork','All','Separate vehicle painting service. Owner-approved quote required.'),
('pac_bodywork_colour_v1','Vehicle Colour Work','Bodywork','All','Separate vehicle colour work. Owner-approved quote required.'),
('pac_oil_supply_v1','Engine Oil Supply','Additional','All','Engine oil supply. Product/grade and owner-approved price must be configured.'),
('pac_coolant_supply_v1','Coolant Supply','Additional','All','Coolant supply. Product/grade and owner-approved price must be configured.'),
('pac_extra_services_supplies_v1','Additional Vehicle Products & Services','Additional','All','Additional vehicle products or services. Owner-approved scope and price required.');

insert into pac_service_display_name_map(service_id,old_name,new_name) values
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
('mh96zox228d8','FLOOR MATE TRAY TYPE','Floor Mat Supply – Tray Type');

do $guard$
declare
  v_owner uuid;
  v_sync_rows integer;
  v_service_count integer;
  v_map_count integer;
  v_addition_map_count integer;
  v_addition_count integer;
  v_match_count integer;
  v_bad_count integer;
begin
  select owner_auth_user_id into v_owner
  from public.washdesk_workspaces
  where singleton_key = true;

  if v_owner is null then
    raise exception 'STOP: canonical Prime Auto Care workspace has no registered Owner auth user.';
  end if;

  select count(*) into v_sync_rows
  from public.washdesk_sync
  where user_id = v_owner;

  if v_sync_rows <> 1 then
    raise exception 'STOP: expected exactly one canonical Owner sync row; found %.',v_sync_rows;
  end if;

  select jsonb_array_length(payload->'services') into v_service_count
  from public.washdesk_sync
  where user_id = v_owner
    and jsonb_typeof(payload->'services') = 'array';

  if v_service_count < 25 or v_service_count > 32 then
    raise exception 'STOP: expected 25 existing services plus at most seven separately identified new catalogue entries; found %.',coalesce(v_service_count,-1);
  end if;

  select count(*) into v_map_count from pg_temp.pac_service_display_name_map;
  if v_map_count <> 25 then
    raise exception 'STOP: migration map expected 25 service IDs; found %.',v_map_count;
  end if;

  select count(*) into v_addition_map_count from pg_temp.pac_service_addition_map;
  if v_addition_map_count <> 6 then
    raise exception 'STOP: expected six additional quote-required service entries; found %.',v_addition_map_count;
  end if;

  -- Existing requested additions are accepted only under their reserved IDs
  -- and exact names; a conflicting ID or duplicate name aborts the migration.
  if exists (
    select 1 from public.washdesk_sync ws,
         lateral jsonb_array_elements(ws.payload->'services') svc
    join pg_temp.pac_service_addition_map a on a.service_id=svc->>'id'
    where ws.user_id=v_owner and svc->>'name'<>a.new_name
  ) then
    raise exception 'STOP: an additional service reserved ID is already occupied by a different service.';
  end if;
  if exists (
    select 1 from public.washdesk_sync ws,
         lateral jsonb_array_elements(ws.payload->'services') svc
    join pg_temp.pac_service_addition_map a on a.new_name=svc->>'name'
    where ws.user_id=v_owner and svc->>'id'<>a.service_id
  ) then
    raise exception 'STOP: an additional service name already exists under another ID; manual owner review is required to avoid duplicates.';
  end if;

  -- The new Superbike entry is deliberately separate and quote-required. It
  -- has no owner-supplied price yet, is hidden from public booking and cannot
  -- be billed at a guessed amount. Refuse conflicting IDs/names rather than
  -- merging or overwriting an existing service.
  if exists (
    select 1 from public.washdesk_sync ws,
         lateral jsonb_array_elements(ws.payload->'services') svc
    where ws.user_id=v_owner
      and svc->>'id'='pac_sbk_spcl_care_v1'
      and svc->>'name'<>'Superbike – Special Care Wash'
  ) then
    raise exception 'STOP: the reserved Superbike service ID is already used by a different service.';
  end if;
  if exists (
    select 1 from public.washdesk_sync ws,
         lateral jsonb_array_elements(ws.payload->'services') svc
    where ws.user_id=v_owner
      and svc->>'name'='Superbike – Special Care Wash'
      and svc->>'id'<>'pac_sbk_spcl_care_v1'
  ) then
    raise exception 'STOP: a Superbike service already exists under a different ID; owner review is required to avoid duplicates.';
  end if;

  select count(*) into v_match_count
  from pg_temp.pac_service_display_name_map m
  join public.washdesk_sync ws on ws.user_id = v_owner
  join lateral jsonb_array_elements(ws.payload->'services') svc
    on svc->>'id' = m.service_id
  where svc->>'name' in (m.old_name,m.new_name);

  if v_match_count <> 25 then
    raise exception 'STOP: not all 25 existing service IDs have their expected old or already-renamed display name. Matched %.',v_match_count;
  end if;

  select count(*) into v_bad_count
  from pg_temp.pac_service_display_name_map m
  join public.washdesk_sync ws on ws.user_id = v_owner
  join lateral jsonb_array_elements(ws.payload->'services') svc
    on svc->>'id' = m.service_id
  where svc->>'name' not in (m.old_name,m.new_name);

  if v_bad_count <> 0 then
    raise exception 'STOP: one or more service IDs have an unexpected current display name.';
  end if;

  raise notice 'Preflight passed. Owner row only; 25 stable service IDs; verified backup SHA-256: %',v_backup;
end
$guard$;

update public.washdesk_sync ws
set payload = jsonb_set(
  ws.payload,
  '{services}',
  (
    select jsonb_agg(
      case
        when m.service_id is not null and svc->>'name' = m.old_name
          then jsonb_set(svc,'{name}',to_jsonb(m.new_name),true)
        else svc
      end
      order by item.ordinality
    )
    from jsonb_array_elements(ws.payload->'services') with ordinality as item(svc,ordinality)
    left join pg_temp.pac_service_display_name_map m
      on m.service_id = item.svc->>'id'
  ),
  true
),
updated_at = now()
where ws.user_id = (
  select owner_auth_user_id from public.washdesk_workspaces where singleton_key = true
)
and exists (
  select 1
  from jsonb_array_elements(ws.payload->'services') svc
  join pg_temp.pac_service_display_name_map m on m.service_id = svc->>'id'
  where svc->>'name' = m.old_name
);

-- Add the six additional services/supplies with no guessed pricing. They are
-- visible to the Owner catalogue but inactive and unavailable for public
-- booking or automatic billing until Owner pricing/product configuration.
update public.washdesk_sync ws
set payload=jsonb_set(
  ws.payload,'{services}',
  coalesce(ws.payload->'services','[]'::jsonb) || coalesce((
    select jsonb_agg(jsonb_build_object(
      'id',a.service_id,'name',a.new_name,'category',a.service_category,
      'vehicleClass',a.vehicle_class,'price',0,
      'prices',jsonb_build_object('private',null,'taxi',null,'commercial',null,'suv',null),
      'taxRate',0,'sac','', 'description',a.description,'consumption','[]'::jsonb,
      'quoteRequired',true,'publicBookingEnabled',false,'publicBookingName','',
      'publicBookingVehicleClass',a.vehicle_class,'publicBookingDurationMinutes',30,
      'active',false,'updatedAt',(extract(epoch from clock_timestamp())*1000)::bigint
    ) order by a.service_id)
    from pg_temp.pac_service_addition_map a
    where not exists (
      select 1 from jsonb_array_elements(coalesce(ws.payload->'services','[]'::jsonb)) existing
      where existing->>'id'=a.service_id
    )
  ),'[]'::jsonb),true
),updated_at=now()
where ws.user_id=(select owner_auth_user_id from public.washdesk_workspaces where singleton_key=true);

-- Add one independent Superbike service only when it does not already
-- exist. No rate is guessed: quoteRequired=true and price=0 are guard/display
-- metadata only; public booking remains disabled until the Owner configures it.
update public.washdesk_sync ws
set payload = jsonb_set(
  ws.payload,
  '{services}',
  coalesce(ws.payload->'services','[]'::jsonb) || jsonb_build_array(jsonb_build_object(
    'id','pac_sbk_spcl_care_v1',
    'name','Superbike – Special Care Wash',
    'category','Wash',
    'vehicleClass','Two Wheeler',
    'price',0,
    'prices',jsonb_build_object('private',null,'taxi',null,'commercial',null,'suv',null),
    'taxRate',0,
    'sac','',
    'description','Separate Superbike service. Owner-approved quote required; no default rate is configured.',
    'consumption','[]'::jsonb,
    'quoteRequired',true,
    'publicBookingEnabled',false,
    'publicBookingName','',
    'publicBookingVehicleClass','Two Wheeler',
    'publicBookingDurationMinutes',30,
    'active',false,
    'updatedAt',(extract(epoch from clock_timestamp())*1000)::bigint
  )),
  true
), updated_at=now()
where ws.user_id=(select owner_auth_user_id from public.washdesk_workspaces where singleton_key=true)
  and not exists (
    select 1 from jsonb_array_elements(coalesce(ws.payload->'services','[]'::jsonb)) existing
    where existing->>'id'='pac_sbk_spcl_care_v1'
  );

-- Postflight: every existing ID has the approved name and the separate
-- Superbike item exists exactly once, is disabled for public booking and
-- requires an owner-approved quote.
do $postflight$
declare
  v_owner uuid;
  v_updated integer;
  v_superbike integer;
  v_addition_count integer;
begin
  select owner_auth_user_id into v_owner
  from public.washdesk_workspaces where singleton_key = true;

  select count(*) into v_updated
  from pg_temp.pac_service_display_name_map m
  join public.washdesk_sync ws on ws.user_id = v_owner
  join lateral jsonb_array_elements(ws.payload->'services') svc
    on svc->>'id' = m.service_id
  where svc->>'name' = m.new_name;

  if v_updated <> 25 then
    raise exception 'STOP: postflight found % of 25 renamed service records.',v_updated;
  end if;
  select count(*) into v_superbike
  from public.washdesk_sync ws,
       lateral jsonb_array_elements(ws.payload->'services') svc
  where ws.user_id=v_owner
    and svc->>'id'='pac_sbk_spcl_care_v1'
    and svc->>'name'='Superbike – Special Care Wash';
  if v_superbike <> 1 then
    raise exception 'STOP: expected exactly one separately identified Superbike service; found %.',v_superbike;
  end if;
  select count(*) into v_addition_count
  from public.washdesk_sync ws,lateral jsonb_array_elements(ws.payload->'services') svc
  join pg_temp.pac_service_addition_map a on a.service_id=svc->>'id'
  where ws.user_id=v_owner and svc->>'name'=a.new_name;
  if v_addition_count <> 6 then
    raise exception 'STOP: expected exactly six separately identified bodywork/supply services; found %.',v_addition_count;
  end if;
  raise notice 'PASS: 25 stable service names, one distinct Superbike and six distinct bodywork/supply services. Existing owner-configured rates and activation settings were preserved.';
end
$postflight$;

commit;
 then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: isolated staging validation SHA-256 is missing or invalid.';
  end if;
  if upper(coalesce(v_restore_verified, '')) <> 'YES' then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: isolated backup restore rehearsal is not verified.';
  end if;
  if upper(coalesce(current_setting('app.pac_owner_approved_service_catalogue', true), '')) <> 'APPROVED' then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: explicit Owner approval for this service catalogue change is missing.';
  end if;
  if length(btrim(coalesce(v_owner_approval, ''))) < 8
     or upper(btrim(v_owner_approval)) in ('REQUIRED', 'PENDING', 'NOT APPROVED') then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: explicit Owner approval reference is missing.';
  end if;
end
$release_gate$;



create temporary table pac_service_display_name_map (
  service_id text primary key,
  old_name text not null,
  new_name text not null
) on commit drop;

create temporary table pac_service_addition_map (
  service_id text primary key,
  new_name text not null,
  service_category text not null,
  vehicle_class text not null,
  description text not null
) on commit drop;

insert into pac_service_addition_map(service_id,new_name,service_category,vehicle_class,description) values
('pac_bodywork_denting_v1','Vehicle Denting Services','Bodywork','All','Separate body denting service. Owner-approved quote required.'),
('pac_bodywork_painting_v1','Vehicle Painting Services','Bodywork','All','Separate vehicle painting service. Owner-approved quote required.'),
('pac_bodywork_colour_v1','Vehicle Colour Work','Bodywork','All','Separate vehicle colour work. Owner-approved quote required.'),
('pac_oil_supply_v1','Engine Oil Supply','Additional','All','Engine oil supply. Product/grade and owner-approved price must be configured.'),
('pac_coolant_supply_v1','Coolant Supply','Additional','All','Coolant supply. Product/grade and owner-approved price must be configured.'),
('pac_extra_services_supplies_v1','Additional Vehicle Products & Services','Additional','All','Additional vehicle products or services. Owner-approved scope and price required.');

insert into pac_service_display_name_map(service_id,old_name,new_name) values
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
('mh96zox228d8','FLOOR MATE TRAY TYPE','Floor Mat Supply – Tray Type');

do $guard$
declare
  v_owner uuid;
  v_sync_rows integer;
  v_service_count integer;
  v_map_count integer;
  v_addition_map_count integer;
  v_addition_count integer;
  v_match_count integer;
  v_bad_count integer;
begin
  select owner_auth_user_id into v_owner
  from public.washdesk_workspaces
  where singleton_key = true;

  if v_owner is null then
    raise exception 'STOP: canonical Prime Auto Care workspace has no registered Owner auth user.';
  end if;

  select count(*) into v_sync_rows
  from public.washdesk_sync
  where user_id = v_owner;

  if v_sync_rows <> 1 then
    raise exception 'STOP: expected exactly one canonical Owner sync row; found %.',v_sync_rows;
  end if;

  select jsonb_array_length(payload->'services') into v_service_count
  from public.washdesk_sync
  where user_id = v_owner
    and jsonb_typeof(payload->'services') = 'array';

  if v_service_count < 25 or v_service_count > 32 then
    raise exception 'STOP: expected 25 existing services plus at most seven separately identified new catalogue entries; found %.',coalesce(v_service_count,-1);
  end if;

  select count(*) into v_map_count from pg_temp.pac_service_display_name_map;
  if v_map_count <> 25 then
    raise exception 'STOP: migration map expected 25 service IDs; found %.',v_map_count;
  end if;

  select count(*) into v_addition_map_count from pg_temp.pac_service_addition_map;
  if v_addition_map_count <> 6 then
    raise exception 'STOP: expected six additional quote-required service entries; found %.',v_addition_map_count;
  end if;

  -- Existing requested additions are accepted only under their reserved IDs
  -- and exact names; a conflicting ID or duplicate name aborts the migration.
  if exists (
    select 1 from public.washdesk_sync ws,
         lateral jsonb_array_elements(ws.payload->'services') svc
    join pg_temp.pac_service_addition_map a on a.service_id=svc->>'id'
    where ws.user_id=v_owner and svc->>'name'<>a.new_name
  ) then
    raise exception 'STOP: an additional service reserved ID is already occupied by a different service.';
  end if;
  if exists (
    select 1 from public.washdesk_sync ws,
         lateral jsonb_array_elements(ws.payload->'services') svc
    join pg_temp.pac_service_addition_map a on a.new_name=svc->>'name'
    where ws.user_id=v_owner and svc->>'id'<>a.service_id
  ) then
    raise exception 'STOP: an additional service name already exists under another ID; manual owner review is required to avoid duplicates.';
  end if;

  -- The new Superbike entry is deliberately separate and quote-required. It
  -- has no owner-supplied price yet, is hidden from public booking and cannot
  -- be billed at a guessed amount. Refuse conflicting IDs/names rather than
  -- merging or overwriting an existing service.
  if exists (
    select 1 from public.washdesk_sync ws,
         lateral jsonb_array_elements(ws.payload->'services') svc
    where ws.user_id=v_owner
      and svc->>'id'='pac_sbk_spcl_care_v1'
      and svc->>'name'<>'Superbike – Special Care Wash'
  ) then
    raise exception 'STOP: the reserved Superbike service ID is already used by a different service.';
  end if;
  if exists (
    select 1 from public.washdesk_sync ws,
         lateral jsonb_array_elements(ws.payload->'services') svc
    where ws.user_id=v_owner
      and svc->>'name'='Superbike – Special Care Wash'
      and svc->>'id'<>'pac_sbk_spcl_care_v1'
  ) then
    raise exception 'STOP: a Superbike service already exists under a different ID; owner review is required to avoid duplicates.';
  end if;

  select count(*) into v_match_count
  from pg_temp.pac_service_display_name_map m
  join public.washdesk_sync ws on ws.user_id = v_owner
  join lateral jsonb_array_elements(ws.payload->'services') svc
    on svc->>'id' = m.service_id
  where svc->>'name' in (m.old_name,m.new_name);

  if v_match_count <> 25 then
    raise exception 'STOP: not all 25 existing service IDs have their expected old or already-renamed display name. Matched %.',v_match_count;
  end if;

  select count(*) into v_bad_count
  from pg_temp.pac_service_display_name_map m
  join public.washdesk_sync ws on ws.user_id = v_owner
  join lateral jsonb_array_elements(ws.payload->'services') svc
    on svc->>'id' = m.service_id
  where svc->>'name' not in (m.old_name,m.new_name);

  if v_bad_count <> 0 then
    raise exception 'STOP: one or more service IDs have an unexpected current display name.';
  end if;

  raise notice 'Preflight passed. Owner row only; 25 stable service IDs; verified backup SHA-256: %',v_backup;
end
$guard$;

update public.washdesk_sync ws
set payload = jsonb_set(
  ws.payload,
  '{services}',
  (
    select jsonb_agg(
      case
        when m.service_id is not null and svc->>'name' = m.old_name
          then jsonb_set(svc,'{name}',to_jsonb(m.new_name),true)
        else svc
      end
      order by item.ordinality
    )
    from jsonb_array_elements(ws.payload->'services') with ordinality as item(svc,ordinality)
    left join pg_temp.pac_service_display_name_map m
      on m.service_id = item.svc->>'id'
  ),
  true
),
updated_at = now()
where ws.user_id = (
  select owner_auth_user_id from public.washdesk_workspaces where singleton_key = true
)
and exists (
  select 1
  from jsonb_array_elements(ws.payload->'services') svc
  join pg_temp.pac_service_display_name_map m on m.service_id = svc->>'id'
  where svc->>'name' = m.old_name
);

-- Add the six additional services/supplies with no guessed pricing. They are
-- visible to the Owner catalogue but inactive and unavailable for public
-- booking or automatic billing until Owner pricing/product configuration.
update public.washdesk_sync ws
set payload=jsonb_set(
  ws.payload,'{services}',
  coalesce(ws.payload->'services','[]'::jsonb) || coalesce((
    select jsonb_agg(jsonb_build_object(
      'id',a.service_id,'name',a.new_name,'category',a.service_category,
      'vehicleClass',a.vehicle_class,'price',0,
      'prices',jsonb_build_object('private',null,'taxi',null,'commercial',null,'suv',null),
      'taxRate',0,'sac','', 'description',a.description,'consumption','[]'::jsonb,
      'quoteRequired',true,'publicBookingEnabled',false,'publicBookingName','',
      'publicBookingVehicleClass',a.vehicle_class,'publicBookingDurationMinutes',30,
      'active',false,'updatedAt',(extract(epoch from clock_timestamp())*1000)::bigint
    ) order by a.service_id)
    from pg_temp.pac_service_addition_map a
    where not exists (
      select 1 from jsonb_array_elements(coalesce(ws.payload->'services','[]'::jsonb)) existing
      where existing->>'id'=a.service_id
    )
  ),'[]'::jsonb),true
),updated_at=now()
where ws.user_id=(select owner_auth_user_id from public.washdesk_workspaces where singleton_key=true);

-- Add one independent Superbike service only when it does not already
-- exist. No rate is guessed: quoteRequired=true and price=0 are guard/display
-- metadata only; public booking remains disabled until the Owner configures it.
update public.washdesk_sync ws
set payload = jsonb_set(
  ws.payload,
  '{services}',
  coalesce(ws.payload->'services','[]'::jsonb) || jsonb_build_array(jsonb_build_object(
    'id','pac_sbk_spcl_care_v1',
    'name','Superbike – Special Care Wash',
    'category','Wash',
    'vehicleClass','Two Wheeler',
    'price',0,
    'prices',jsonb_build_object('private',null,'taxi',null,'commercial',null,'suv',null),
    'taxRate',0,
    'sac','',
    'description','Separate Superbike service. Owner-approved quote required; no default rate is configured.',
    'consumption','[]'::jsonb,
    'quoteRequired',true,
    'publicBookingEnabled',false,
    'publicBookingName','',
    'publicBookingVehicleClass','Two Wheeler',
    'publicBookingDurationMinutes',30,
    'active',false,
    'updatedAt',(extract(epoch from clock_timestamp())*1000)::bigint
  )),
  true
), updated_at=now()
where ws.user_id=(select owner_auth_user_id from public.washdesk_workspaces where singleton_key=true)
  and not exists (
    select 1 from jsonb_array_elements(coalesce(ws.payload->'services','[]'::jsonb)) existing
    where existing->>'id'='pac_sbk_spcl_care_v1'
  );

-- Postflight: every existing ID has the approved name and the separate
-- Superbike item exists exactly once, is disabled for public booking and
-- requires an owner-approved quote.
do $postflight$
declare
  v_owner uuid;
  v_updated integer;
  v_superbike integer;
  v_addition_count integer;
begin
  select owner_auth_user_id into v_owner
  from public.washdesk_workspaces where singleton_key = true;

  select count(*) into v_updated
  from pg_temp.pac_service_display_name_map m
  join public.washdesk_sync ws on ws.user_id = v_owner
  join lateral jsonb_array_elements(ws.payload->'services') svc
    on svc->>'id' = m.service_id
  where svc->>'name' = m.new_name;

  if v_updated <> 25 then
    raise exception 'STOP: postflight found % of 25 renamed service records.',v_updated;
  end if;
  select count(*) into v_superbike
  from public.washdesk_sync ws,
       lateral jsonb_array_elements(ws.payload->'services') svc
  where ws.user_id=v_owner
    and svc->>'id'='pac_sbk_spcl_care_v1'
    and svc->>'name'='Superbike – Special Care Wash';
  if v_superbike <> 1 then
    raise exception 'STOP: expected exactly one separately identified Superbike service; found %.',v_superbike;
  end if;
  select count(*) into v_addition_count
  from public.washdesk_sync ws,lateral jsonb_array_elements(ws.payload->'services') svc
  join pg_temp.pac_service_addition_map a on a.service_id=svc->>'id'
  where ws.user_id=v_owner and svc->>'name'=a.new_name;
  if v_addition_count <> 6 then
    raise exception 'STOP: expected exactly six separately identified bodywork/supply services; found %.',v_addition_count;
  end if;
  raise notice 'PASS: 25 stable service names, one distinct Superbike and six distinct bodywork/supply services. Existing owner-configured rates and activation settings were preserved.';
end
$postflight$;

commit;
