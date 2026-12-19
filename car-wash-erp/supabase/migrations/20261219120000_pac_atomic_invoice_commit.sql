create table if not exists public.washdesk_invoice_idempotency (
  user_id uuid not null references auth.users(id) on delete cascade,
  invoice_id text not null check (length(btrim(invoice_id)) between 1 and 128),
  invoice_date date not null,
  invoice_number text not null check (length(btrim(invoice_number)) between 1 and 64),
  created_at timestamptz not null default now(),
  constraint washdesk_invoice_idempotency_pkey primary key (user_id, invoice_id),
  constraint washdesk_invoice_idempotency_number_key unique (user_id, invoice_date, invoice_number)
);
alter table public.washdesk_invoice_idempotency enable row level security;
revoke all on table public.washdesk_invoice_idempotency from public, anon, authenticated;
CREATE OR REPLACE FUNCTION public.washdesk_commit_invoice(p_payload jsonb, p_invoice_id text, p_invoice_date date, p_prefix text DEFAULT 'CW'::text, p_min_next_value integer DEFAULT 1)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
 SET statement_timeout TO '30s'
 SET lock_timeout TO '12s'
AS $function$
declare
  v_auth_user uuid := auth.uid();
  v_owner_user uuid;
  v_invoice jsonb;
  v_invoice_count integer;
  v_invoice_number text;
  v_existing_date date;
  v_grand_total numeric;
  v_gross numeric;
  v_line_discount numeric;
  v_pre_taxable numeric;
  v_overall_discount numeric;
  v_expected_taxable numeric;
  v_expected_tax numeric;
  v_expected_grand numeric;
  v_amount_received numeric;
  v_invoice_rows jsonb;
  v_payload jsonb;
  v_result jsonb;
begin
  if v_auth_user is null then raise exception 'Authentication required'; end if;

  select w.owner_auth_user_id into v_owner_user
  from public.washdesk_workspace_members m
  join public.washdesk_workspaces w on w.id = m.workspace_id
  where m.auth_user_id = v_auth_user and m.role = 'owner'
  limit 1;

  if v_owner_user is null then
    raise exception 'Only the Prime Auto Care Workspace Owner can commit business invoices.';
  end if;

  -- Serialize all invoice commits for this owner, including the no-row-yet
  -- idempotency case, before allocating a number or locking the workspace row.
  perform pg_advisory_xact_lock(hashtextextended(v_owner_user::text, 0));

  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'A valid business data object is required.';
  end if;
  if coalesce(p_payload->'meta'->>'stockLedgerVersion','') <> '1' then
    raise exception using errcode = 'P0001', message = 'CLOUD_SCHEMA_UPDATE_REQUIRED';
  end if;
  if nullif(btrim(coalesce(p_invoice_id, '')), '') is null or p_invoice_date is null then
    raise exception 'Invoice ID and invoice date are required.';
  end if;
  if jsonb_typeof(p_payload->'invoices') <> 'array' then
    raise exception 'The invoice payload is missing its invoice collection.';
  end if;
  if p_payload ? 'payments' and jsonb_typeof(p_payload->'payments') <> 'array' then
    raise exception 'The payment collection must be an array.';
  end if;

  select count(*), (array_agg(item))[1]
  into v_invoice_count, v_invoice
  from jsonb_array_elements(p_payload->'invoices') as rows(item)
  where item->>'id' = p_invoice_id;
  if v_invoice_count <> 1 then
    raise exception 'The invoice ID must appear exactly once in the submitted payload.';
  end if;
  if coalesce(v_invoice->>'date','') <> p_invoice_date::text then
    raise exception 'Invoice date does not match the transaction date.';
  end if;

  if nullif(v_invoice->>'customerId','') is not null and not exists (
    select 1 from jsonb_array_elements(coalesce(p_payload->'customers','[]'::jsonb)) x(item)
    where item->>'id' = v_invoice->>'customerId'
  ) then raise exception 'The selected customer is missing from the invoice payload.'; end if;

  if nullif(v_invoice->>'vehicleId','') is not null and not exists (
    select 1 from jsonb_array_elements(coalesce(p_payload->'vehicles','[]'::jsonb)) x(item)
    where item->>'id' = v_invoice->>'vehicleId'
      and (nullif(v_invoice->>'customerId','') is null or item->>'customerId' = v_invoice->>'customerId')
  ) then raise exception 'The selected vehicle is missing or is linked to a different customer.'; end if;

  if jsonb_typeof(coalesce(v_invoice->'staffIds','[]'::jsonb)) <> 'array' then
    raise exception 'Assigned staff IDs must be an array.';
  end if;
  if exists (
    select 1
    from jsonb_array_elements_text(coalesce(v_invoice->'staffIds','[]'::jsonb)) assigned(staff_id)
    where not exists (
      select 1 from jsonb_array_elements(coalesce(p_payload->'staff','[]'::jsonb)) staff(item)
      where item->>'id' = assigned.staff_id
    )
  ) then raise exception 'One or more assigned staff members are missing from the invoice payload.'; end if;

  if exists (
    select 1
    from jsonb_array_elements(coalesce(v_invoice->'lines','[]'::jsonb)) lines(item)
    where nullif(item->>'refId','') is not null
      and lower(coalesce(item->>'kind','')) = 'service'
      and not exists (
        select 1 from jsonb_array_elements(coalesce(p_payload->'services','[]'::jsonb)) refs(item_ref)
        where item_ref->>'id' = item->>'refId'
      )
  ) then raise exception 'One or more selected services are missing from the invoice payload.'; end if;

  if exists (
    select 1
    from jsonb_array_elements(coalesce(v_invoice->'lines','[]'::jsonb)) lines(item)
    where nullif(item->>'refId','') is not null
      and lower(coalesce(item->>'kind','')) = 'product'
      and not exists (
        select 1 from jsonb_array_elements(coalesce(p_payload->'products','[]'::jsonb)) refs(item_ref)
        where item_ref->>'id' = item->>'refId'
      )
  ) then raise exception 'One or more selected products are missing from the invoice payload.'; end if;


  if jsonb_typeof(coalesce(v_invoice->'lines','[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(v_invoice->'lines','[]'::jsonb)) = 0 then
    raise exception 'At least one service or product line is required.';
  end if;
  if exists (
    select 1 from jsonb_array_elements(v_invoice->'lines') lines(item)
    where public.washdesk_safe_number(item->>'qty') <= 0
       or public.washdesk_safe_number(item->>'rate') < 0
       or public.washdesk_safe_number(item->>'discount') < 0
       or public.washdesk_safe_number(item->>'discount') > public.washdesk_safe_number(item->>'qty') * public.washdesk_safe_number(item->>'rate') + 0.009
       or public.washdesk_safe_number(item->>'taxRate') < 0
       or public.washdesk_safe_number(item->>'taxRate') > 100
  ) then
    raise exception 'Invoice line quantity, rate, line discount or GST rate is invalid.';
  end if;
  select coalesce(sum(public.washdesk_safe_number(item->>'qty') * public.washdesk_safe_number(item->>'rate')),0),
         coalesce(sum(public.washdesk_safe_number(item->>'discount')),0)
    into v_gross, v_line_discount
    from jsonb_array_elements(v_invoice->'lines') lines(item);
  v_pre_taxable := greatest(0, v_gross - v_line_discount);
  v_overall_discount := public.washdesk_safe_number(v_invoice->>'discount');
  if v_overall_discount < 0 or v_overall_discount > v_pre_taxable + 0.009 then
    raise exception 'Overall discount cannot exceed the remaining line value.';
  end if;
  if coalesce((v_invoice->>'complimentary')::boolean,false) then
    if abs(v_overall_discount - v_pre_taxable) > 0.02 then
      raise exception 'Complimentary invoice discount must cancel the full remaining line value.';
    end if;
    v_expected_taxable := 0; v_expected_tax := 0; v_expected_grand := 0;
  else
    v_expected_taxable := greatest(0, v_pre_taxable - v_overall_discount);
    select coalesce(sum(
      greatest(0,
        greatest(0, public.washdesk_safe_number(item->>'qty') * public.washdesk_safe_number(item->>'rate') - public.washdesk_safe_number(item->>'discount'))
        - case when v_pre_taxable > 0 then v_overall_discount * greatest(0, public.washdesk_safe_number(item->>'qty') * public.washdesk_safe_number(item->>'rate') - public.washdesk_safe_number(item->>'discount')) / v_pre_taxable else 0 end
      ) * case when coalesce((v_invoice->>'gstRegistered')::boolean,false) then public.washdesk_safe_number(item->>'taxRate') else 0 end / 100
    ),0)
      into v_expected_tax
      from jsonb_array_elements(v_invoice->'lines') lines(item);
    v_expected_grand := v_expected_taxable + v_expected_tax;
  end if;
  if abs(public.washdesk_safe_number(v_invoice->>'subtotal') - v_gross) > 0.02 then
    raise exception 'Invoice subtotal does not match its service and product lines.';
  end if;
  if abs(public.washdesk_safe_number(v_invoice->>'lineDiscount') - v_line_discount) > 0.02 then
    raise exception 'Invoice line discount does not match its line items.';
  end if;
  if abs(public.washdesk_safe_number(v_invoice->>'taxable') - v_expected_taxable) > 0.02 then
    raise exception 'Invoice taxable amount does not match the validated discount calculation.';
  end if;
  if abs(public.washdesk_safe_number(v_invoice->>'tax') - v_expected_tax) > 0.02 then
    raise exception 'Invoice GST amount does not match the validated service and product tax rates.';
  end if;
  v_grand_total := public.washdesk_safe_number(v_invoice->>'grandTotal');
  if abs(v_grand_total - v_expected_grand) > 0.02 then
    raise exception 'Invoice grand total does not match the validated subtotal, discount and GST calculation.';
  end if;

  if v_grand_total < 0 then raise exception 'Invoice total cannot be negative.'; end if;

  select coalesce(sum(public.washdesk_safe_number(item->>'amount')), 0)
  into v_amount_received
  from jsonb_array_elements(coalesce(p_payload->'payments','[]'::jsonb)) rows(item)
  where item->>'invoiceId' = p_invoice_id;

  if exists (
    select 1 from jsonb_array_elements(coalesce(p_payload->'payments','[]'::jsonb)) rows(item)
    where item->>'invoiceId' = p_invoice_id
      and public.washdesk_safe_number(item->>'amount') < 0
  ) then raise exception 'Payment amount cannot be negative.'; end if;

  if v_amount_received > v_grand_total + 0.009 then
    raise exception 'Payment received cannot exceed the invoice total.';
  end if;
  if coalesce((v_invoice->>'complimentary')::boolean, false)
     and (v_grand_total > 0.009 or v_amount_received > 0.009) then
    raise exception 'A complimentary invoice must have a zero total and zero payment.';
  end if;

  select invoice_number, invoice_date
  into v_invoice_number, v_existing_date
  from public.washdesk_invoice_idempotency
  where user_id = v_owner_user and invoice_id = p_invoice_id
  for update;

  if found then
    if v_existing_date <> p_invoice_date then
      raise exception using errcode = '23505', message = 'INVOICE_IDEMPOTENCY_CONFLICT';
    end if;
  else
    v_invoice_number := public.washdesk_next_invoice_number_owner_internal(
      p_prefix, p_invoice_date, greatest(1, coalesce(p_min_next_value, 1))
    );
    insert into public.washdesk_invoice_idempotency(user_id, invoice_id, invoice_date, invoice_number)
    values (v_owner_user, p_invoice_id, p_invoice_date, v_invoice_number);
  end if;

  select coalesce(jsonb_agg(
    case when item->>'id' = p_invoice_id then
      jsonb_set(
        jsonb_set(item, '{number}', to_jsonb(v_invoice_number), true),
        '{idempotencyKey}', to_jsonb(p_invoice_id), true
      )
    else item end order by ordinality
  ), '[]'::jsonb)
  into v_invoice_rows
  from jsonb_array_elements(p_payload->'invoices') with ordinality as rows(item, ordinality);

  v_payload := jsonb_set(p_payload, '{invoices}', v_invoice_rows, true);
  v_result := public.washdesk_merge_sync_owner_internal(v_payload);

  return jsonb_build_object(
    'ok', true,
    'invoice_id', p_invoice_id,
    'invoice_number', v_invoice_number,
    'payload', v_result
  );
end;
$function$
;
revoke all on function public.washdesk_commit_invoice(jsonb, text, date, text, integer) from public, anon;
grant execute on function public.washdesk_commit_invoice(jsonb, text, date, text, integer) to authenticated;
