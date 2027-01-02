\set ON_ERROR_STOP on

-- This database is disposable CI PostgreSQL, never the production project.
do $roles$
begin
  if not exists(select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
end;
$roles$;

-- Synthetic evidence values satisfy only this isolated test. They are not
-- evidence for or permission to apply this migration to production.
set app.pac_verified_backup_sha256 = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
set app.pac_staging_validation_sha256 = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
set app.pac_backup_restore_verified = 'YES';
set app.pac_owner_approval_reference = 'ISOLATED-VEHICLE-CI-APPROVAL';

\ir ../supabase/migrations/20270101000100_pac_vehicle_archive_uniqueness.sql

do $vehicle_archive_tests$
declare
  v_signature regprocedure := 'public.washdesk_assert_unique_customer_keys(jsonb)'::regprocedure;
  v_volatility "char";
  v_security_definer boolean;
  v_config text[];
begin
  -- The same normalised plate may exist once archived and once active.
  perform public.washdesk_assert_unique_customer_keys(jsonb_build_object(
    'customers','[]'::jsonb,
    'vehicles',jsonb_build_array(
      jsonb_build_object('id','old-vehicle','number','GJ-05 AB 1234','archivedAt','2026-12-01T10:00:00.000Z'),
      jsonb_build_object('id','new-vehicle','number','gj05ab1234')
    )
  ));

  -- Multiple archived rows do not reserve an active registration.
  perform public.washdesk_assert_unique_customer_keys(jsonb_build_object(
    'vehicles',jsonb_build_array(
      jsonb_build_object('id','old-1','number','GJ05AB1234','archivedAt','2026-01-01T00:00:00Z'),
      jsonb_build_object('id','old-2','number','GJ-05-AB-1234','archivedAt','2026-02-01T00:00:00Z')
    )
  ));

  -- Legacy records without archivedAt, null archivedAt and blank archivedAt
  -- all remain active and continue to participate in duplicate detection.
  perform public.washdesk_assert_unique_customer_keys(jsonb_build_object(
    'vehicles',jsonb_build_array(
      jsonb_build_object('id','legacy-active','number','GJ05AB1234'),
      jsonb_build_object('id','blank-archive-active','number','GJ-05-AB-1234','archivedAt','')
    )
  ));
  raise exception 'TEST_FAILED: two active normalized vehicle registrations were accepted.';
exception
  when unique_violation then
    if sqlerrm not like '%DUPLICATE_VEHICLE_REGISTRATION%' then raise; end if;
end;
$vehicle_archive_tests$;

-- One active plate is valid.
select public.washdesk_assert_unique_customer_keys(jsonb_build_object(
  'customers','[]'::jsonb,
  'vehicles',jsonb_build_array(jsonb_build_object('id','single','number','GJ05AB1234'))
));

-- Restore conflicts are rejected if the normalized plate is already active.
do $restore_conflict$
begin
  perform public.washdesk_assert_unique_customer_keys(jsonb_build_object(
    'vehicles',jsonb_build_array(
      jsonb_build_object('id','restoring','number','GJ-05 AB 1234','archivedAt',null),
      jsonb_build_object('id','active','number','gj05ab1234')
    )
  ));
  raise exception 'TEST_FAILED: restoring a vehicle that conflicts with an active plate was accepted.';
exception
  when unique_violation then
    if sqlerrm not like '%DUPLICATE_VEHICLE_REGISTRATION%' then raise; end if;
end;
$restore_conflict$;

-- Phone normalization is deliberately unchanged by the vehicle migration.
do $customer_phone_guard$
begin
  perform public.washdesk_assert_unique_customer_keys(jsonb_build_object(
    'customers',jsonb_build_array(
      jsonb_build_object('id','customer-1','phone','9876543210'),
      jsonb_build_object('id','customer-2','phone','+91 9876543210')
    )
  ));
  raise exception 'TEST_FAILED: duplicate normalized customer mobile was accepted.';
exception
  when unique_violation then
    if sqlerrm not like '%DUPLICATE_CUSTOMER_MOBILE%' then raise; end if;
end;
$customer_phone_guard$;

-- Verify least-privilege execution and invoker/immutable behavior.
do $security$
declare
  v_definer boolean;
  v_volatility "char";
  v_config text[];
begin
  select prosecdef, provolatile, proconfig
    into v_definer, v_volatility, v_config
  from pg_proc where oid='public.washdesk_assert_unique_customer_keys(jsonb)'::regprocedure;
  if v_definer then raise exception 'Vehicle uniqueness validator must not be SECURITY DEFINER.'; end if;
  if v_volatility <> 'i' then raise exception 'Vehicle uniqueness validator must remain immutable.'; end if;
  if not exists(select 1 from unnest(v_config) as cfg(setting) where split_part(setting,'=',1)='search_path' and trim(both '"' from substr(setting,position('=' in setting)+1))='') then
    raise exception 'Vehicle uniqueness validator must pin an empty search_path.';
  end if;
  if not has_function_privilege('authenticated', 'public.washdesk_assert_unique_customer_keys(jsonb)', 'EXECUTE') then
    raise exception 'Authenticated merge role must execute vehicle uniqueness validator.';
  end if;
  if has_function_privilege('anon', 'public.washdesk_assert_unique_customer_keys(jsonb)', 'EXECUTE') then
    raise exception 'Anonymous role must not execute the internal vehicle uniqueness validator.';
  end if;
end;
$security$;

select 'PASS: archived registrations do not reserve active plates; active duplicates, restore conflicts and duplicate customer mobiles remain rejected; validator permissions/search_path are safe.' as result;
