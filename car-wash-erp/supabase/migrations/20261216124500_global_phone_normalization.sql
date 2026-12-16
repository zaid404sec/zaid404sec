-- Canonicalise customer phone numbers as E.164 digits for cross-device duplicate detection.
-- Plain 10-digit Indian mobiles retain the app's existing +91 default; other countries
-- must include their country code. This changes function logic only and does not rewrite data.
create or replace function public.washdesk_assert_unique_customer_keys(p_payload jsonb)
returns void
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_duplicate text;
begin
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

  select normalized_registration into v_duplicate
  from (
    select regexp_replace(upper(coalesce(item->>'number', '')), '[^A-Z0-9]', '', 'g') as normalized_registration
    from jsonb_array_elements(
      case when jsonb_typeof(p_payload->'vehicles') = 'array'
        then p_payload->'vehicles' else '[]'::jsonb end
    ) as vehicle_rows(item)
  ) normalized_vehicles
  where normalized_registration <> ''
  group by normalized_registration
  having count(*) > 1
  limit 1;

  if v_duplicate is not null then
    raise exception using
      errcode = '23505',
      message = 'DUPLICATE_VEHICLE_REGISTRATION',
      detail = 'The same normalized vehicle registration number is assigned to more than one vehicle: ' || v_duplicate;
  end if;
end;
$$;
