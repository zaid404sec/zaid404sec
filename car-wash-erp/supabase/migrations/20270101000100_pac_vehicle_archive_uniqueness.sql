-- PRIME AUTO CARE — archived vehicle registration uniqueness.
-- Owner-approved forward migration only; never apply directly to production before
-- the complete backup/restore/staging/security/approval release gate is satisfied.
--
-- Archived vehicles retain their stable ID and every historical reference, but no
-- longer reserve an active registration plate. Restoring an archived vehicle is
-- allowed only if its normalized plate is not assigned to another active vehicle.
-- Existing customers, vehicles, invoices, bookings, payments and history are not
-- rewritten by this migration.

begin;

do $release_gate$
declare
  v_backup_sha text := current_setting('app.pac_verified_backup_sha256', true);
  v_staging_sha text := current_setting('app.pac_staging_validation_sha256', true);
  v_restore_verified text := current_setting('app.pac_backup_restore_verified', true);
  v_owner_approval text := current_setting('app.pac_owner_approval_reference', true);
begin
  if coalesce(v_backup_sha, '') !~ '^[A-Fa-f0-9]{64}$' then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: verified Owner Cloud Backup SHA-256 is missing or invalid.';
  end if;
  if coalesce(v_staging_sha, '') !~ '^[A-Fa-f0-9]{64}$' then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: isolated staging validation SHA-256 is missing or invalid.';
  end if;
  if upper(coalesce(v_restore_verified, '')) <> 'YES' then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: isolated backup restore rehearsal is not verified.';
  end if;
  if length(btrim(coalesce(v_owner_approval, ''))) < 8 then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: explicit Owner approval reference is missing.';
  end if;
end;
$release_gate$;

create or replace function public.washdesk_assert_unique_customer_keys(p_payload jsonb)
returns void
language plpgsql
immutable
set search_path = ''
as $function$
declare
  v_duplicate text;
begin
  -- Customer phone duplicate protection is unchanged.
  select normalized_phone into v_duplicate
  from (
    select
      case
        when digits ~ '^00[1-9][0-9]{6,13}$' then substring(digits from 3)
        when digits ~ '^0[6-9][0-9]{9}$' then '91' || right(digits, 10)
        when digits ~ '^[6-9][0-9]{9}$' then '91' || digits
        else digits
      end as normalized_phone
    from (
      select regexp_replace(coalesce(item->>'phone', ''), '[^0-9]', '', 'g') as digits
      from jsonb_array_elements(
        case when jsonb_typeof(p_payload->'customers') = 'array'
          then p_payload->'customers' else '[]'::jsonb end
      ) as customer_rows(item)
    ) raw_phones
  ) normalized_phones
  where normalized_phone <> ''
  group by normalized_phone
  having count(*) > 1
  limit 1;

  if v_duplicate is not null then
    raise exception using
      errcode = '23505',
      message = 'DUPLICATE_CUSTOMER_MOBILE',
      detail = 'The same normalized mobile number is assigned to more than one customer: ' || v_duplicate;
  end if;

  -- Legacy vehicles without archivedAt are active. Any non-empty archivedAt
  -- value marks the vehicle archived; preserve the original record unchanged.
  -- Compare only active plates so an archived vehicle does not reserve a plate.
  select normalized_registration into v_duplicate
  from (
    select regexp_replace(upper(coalesce(item->>'number', '')), '[^A-Z0-9]', '', 'g') as normalized_registration
    from jsonb_array_elements(
      case when jsonb_typeof(p_payload->'vehicles') = 'array'
        then p_payload->'vehicles' else '[]'::jsonb end
    ) as vehicle_rows(item)
    where nullif(btrim(coalesce(item->>'archivedAt', '')), '') is null
  ) normalized_vehicles
  where normalized_registration <> ''
  group by normalized_registration
  having count(*) > 1
  limit 1;

  if v_duplicate is not null then
    raise exception using
      errcode = '23505',
      message = 'DUPLICATE_VEHICLE_REGISTRATION',
      detail = 'The same normalized active vehicle registration number is assigned to more than one active vehicle: ' || v_duplicate;
  end if;
end;
$function$;

-- The validator is an internal guard. Expose execution only to authenticated
-- sessions; the canonical merge RPC itself remains Owner-authorized server-side.
revoke all on function public.washdesk_assert_unique_customer_keys(jsonb) from public;
revoke all on function public.washdesk_assert_unique_customer_keys(jsonb) from anon;
grant execute on function public.washdesk_assert_unique_customer_keys(jsonb) to authenticated;

comment on function public.washdesk_assert_unique_customer_keys(jsonb) is
  'Validates unique customer phones and unique normalized registrations among active vehicles. Archived vehicles retain history but do not reserve active plates.';

commit;
