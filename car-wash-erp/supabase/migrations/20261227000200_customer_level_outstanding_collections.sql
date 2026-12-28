-- PRIME AUTO CARE — CUSTOMER-LEVEL OUTSTANDING COLLECTIONS
-- Additive migration. Preserves the canonical washdesk_sync snapshot and all
-- existing customer, invoice and payment IDs.
--
-- Invoice balances remain derived from the existing payload->payments array.
-- This table is the collection header/audit trail, not a second invoice ledger.
-- One collection may allocate to multiple invoices; each allocation is also
-- appended as a normal existing payment row with customerPaymentId.
--
-- Apply only after a verified Owner Cloud Backup and staging validation.
--
-- HARD RELEASE GATE: this migration intentionally fails closed unless the
-- operator supplies session-scoped evidence for all prerequisites. Set these
-- custom GUCs in the same database session before executing this migration.
-- Do not commit real hashes or approval references to Git. If the backup,
-- isolated restore, staging validation or explicit Owner approval is missing,
-- leave the variables unset and this migration stops before any DDL.
--   app.pac_verified_backup_sha256       = 64-hex SHA-256 of verified backup
--   app.pac_staging_validation_sha256    = 64-hex SHA-256 of staging evidence
--   app.pac_backup_restore_verified      = YES
--   app.pac_owner_approval_reference     = non-empty change/approval reference
-- Hashes are evidence pointers, not a substitute for reviewing backup
-- contents, restore report, migration diff and explicit approval record.

begin;

do $release_gate$
declare
  v_backup_sha text := current_setting('app.pac_verified_backup_sha256', true);
  v_staging_sha text := current_setting('app.pac_staging_validation_sha256', true);
  v_restore_verified text := current_setting('app.pac_backup_restore_verified', true);
  v_owner_approval text := current_setting('app.pac_owner_approval_reference', true);
begin
  if coalesce(v_backup_sha, '') !~ '^[A-Fa-f0-9]{64}
  payment_id uuid primary key,
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete restrict,
  owner_user_id uuid not null references auth.users(id) on delete restrict,
  customer_id text not null,
  customer_name text not null,
  payment_date date not null,
  amount numeric(14,2) not null check (amount > 0),
  payment_method text not null
    check (payment_method in ('Cash','Online / UPI','Bank Transfer','Other')),
  transaction_reference text,
  notes text,
  previous_outstanding numeric(14,2) not null check (previous_outstanding >= 0),
  remaining_outstanding numeric(14,2) not null check (remaining_outstanding >= 0),
  recorded_by uuid not null references auth.users(id) on delete restrict,
  recorded_by_label text not null,
  allocation_details jsonb not null check (jsonb_typeof(allocation_details) = 'array'),
  idempotency_key text not null check (length(btrim(idempotency_key)) between 16 and 128),
  status text not null default 'posted' check (status in ('posted','reversed')),
  reversal_reason text,
  reversed_at timestamptz,
  reversed_by uuid references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint washdesk_customer_payment_idempotency_key
    unique (owner_user_id,idempotency_key)
);

create index if not exists washdesk_customer_payment_customer_history_idx
  on public.washdesk_customer_payment_transactions(workspace_id,customer_id,payment_date desc,created_at desc);
create index if not exists washdesk_customer_payment_owner_history_idx
  on public.washdesk_customer_payment_transactions(owner_user_id,created_at desc);

alter table public.washdesk_customer_payment_transactions enable row level security;
revoke all on table public.washdesk_customer_payment_transactions from public,anon;
grant select on table public.washdesk_customer_payment_transactions to authenticated;

drop policy if exists washdesk_customer_payment_owner_read
  on public.washdesk_customer_payment_transactions;
create policy washdesk_customer_payment_owner_read
on public.washdesk_customer_payment_transactions
for select
to authenticated
using (
  owner_user_id = (select auth.uid())
  and exists (
    select 1
    from public.washdesk_workspace_members m
    where m.workspace_id = washdesk_customer_payment_transactions.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
);

create or replace function public.washdesk_collect_customer_payment(
  p_payment_id uuid,
  p_customer_id text,
  p_amount numeric,
  p_payment_method text,
  p_payment_date date,
  p_transaction_reference text,
  p_notes text,
  p_recorded_by_label text,
  p_idempotency_key text,
  p_manual_allocations jsonb default null
)
returns jsonb
language plpgsql
security definer
set search_path to ''
set statement_timeout to '30s'
set lock_timeout to '12s'
as $function$
declare
  v_auth_user uuid := auth.uid();
  v_owner_user uuid;
  v_workspace_id uuid;
  v_payload jsonb;
  v_canonical jsonb;
  v_customer_name text;
  v_open_invoices jsonb := '[]'::jsonb;
  v_total_due numeric(14,2) := 0;
  v_amount numeric(14,2);
  v_remaining numeric(14,2);
  v_manual_total numeric(14,2) := 0;
  v_allocations jsonb := '[]'::jsonb;
  v_final_allocations jsonb := '[]'::jsonb;
  v_payments jsonb;
  v_open_invoice jsonb;
  v_input jsonb;
  v_alloc numeric(14,2);
  v_due numeric(14,2);
  v_child_payment_id text;
  v_payment_row jsonb;
  v_method_for_invoice text;
  v_created_ms bigint;
  v_existing_payment_id uuid;
  v_existing_transaction jsonb;
  v_payment_count integer;
  v_distinct_invoice_count integer;
begin
  if v_auth_user is null then
    raise exception 'Authentication required.';
  end if;

  select w.owner_auth_user_id,w.id
    into v_owner_user,v_workspace_id
  from public.washdesk_workspace_members m
  join public.washdesk_workspaces w on w.id=m.workspace_id
  where m.auth_user_id=v_auth_user and m.role='owner'
  limit 1;

  if v_owner_user is null or v_owner_user <> v_auth_user then
    raise exception 'OWNER_ACCESS_REQUIRED: Only the signed-in Prime Auto Care Owner can collect customer payments.';
  end if;

  if p_payment_id is null
     or nullif(btrim(coalesce(p_customer_id,'')),'') is null
     or nullif(btrim(coalesce(p_idempotency_key,'')),'') is null
     or length(btrim(p_idempotency_key)) < 16
     or length(btrim(p_idempotency_key)) > 128
     or p_amount is null
     or p_payment_method is null
     or length(coalesce(p_transaction_reference,'')) > 120
     or length(coalesce(p_notes,'')) > 500
     or length(coalesce(p_recorded_by_label,'')) > 100
     or p_payment_date is null
     or p_payment_date > (now() at time zone 'Asia/Kolkata')::date then
    raise exception 'A valid customer, payment ID, idempotency key and non-future payment date are required.';
  end if;

  if p_payment_method not in ('Cash','Online / UPI','Bank Transfer','Other') then
    raise exception 'Unsupported payment method.';
  end if;
  if coalesce(p_amount::text,'') in ('NaN','Infinity','-Infinity') then
    raise exception 'Payment amount must be a finite currency value.';
  end if;
  v_amount := round(p_amount,2);
  if v_amount <= 0 then
    raise exception 'Payment amount must be greater than zero.';
  end if;

  -- Serialize against invoice commits and other customer-level collections
  -- for the same canonical Owner snapshot.
  perform pg_advisory_xact_lock(hashtextextended(v_owner_user::text,0));

  select payment_id into v_existing_payment_id
  from public.washdesk_customer_payment_transactions
  where owner_user_id=v_owner_user and idempotency_key=p_idempotency_key
  for update;

  if found then
    select payload into v_payload
    from public.washdesk_sync
    where user_id=v_owner_user;
    select to_jsonb(t) into v_existing_transaction
    from public.washdesk_customer_payment_transactions t
    where t.payment_id=v_existing_payment_id;
    return jsonb_build_object(
      'ok',true,'duplicate',true,
      'payment_id',v_existing_payment_id,
      'transaction',v_existing_transaction,
      'payload',v_payload
    );
  end if;

  select payload into v_payload
  from public.washdesk_sync
  where user_id=v_owner_user
  for update;

  if not found or jsonb_typeof(v_payload->'invoices') <> 'array'
     or jsonb_typeof(v_payload->'payments') <> 'array'
     or jsonb_typeof(v_payload->'customers') <> 'array' then
    raise exception 'The canonical Owner business snapshot is incomplete. Refresh cloud sync before collecting payment.';
  end if;

  select item->>'name' into v_customer_name
  from jsonb_array_elements(v_payload->'customers') as customers(item)
  where item->>'id'=p_customer_id
  limit 1;

  if v_customer_name is null then
    raise exception 'The selected customer does not exist in the canonical Owner snapshot.';
  end if;

  -- Build the current due list from invoice totals minus active existing
  -- payment rows. Cancelled and complimentary invoices are never allocated.
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'invoice_id',invoice_id,
        'invoice_number',invoice_number,
        'invoice_date',invoice_date,
        'created_at',created_at,
        'due',due_amount
      )
      order by invoice_date,created_at,invoice_id
    ),
    '[]'::jsonb
  )
  into v_open_invoices
  from (
    select
      inv.item->>'id' as invoice_id,
      coalesce(inv.item->>'number','') as invoice_number,
      coalesce(inv.item->>'date','') as invoice_date,
      coalesce(inv.item->>'createdAt','0') as created_at,
      round(greatest(
        0,
        public.washdesk_safe_number(inv.item->>'grandTotal')
        - coalesce((
          select sum(public.washdesk_safe_number(pay.item->>'amount'))
          from jsonb_array_elements(v_payload->'payments') as pay(item)
          where pay.item->>'invoiceId'=inv.item->>'id'
            and coalesce(pay.item->>'status','posted') <> 'voided'
            and nullif(pay.item->>'voidedAt','') is null
        ),0)
      ),2) as due_amount
    from jsonb_array_elements(v_payload->'invoices') as inv(item)
    where inv.item->>'customerId'=p_customer_id
      and coalesce((inv.item->>'cancelled')::boolean,false)=false
      and coalesce((inv.item->>'complimentary')::boolean,false)=false
  ) open_rows
  where due_amount > 0.009;

  select coalesce(sum(public.washdesk_safe_number(item->>'due')),0)
    into v_total_due
  from jsonb_array_elements(v_open_invoices) as rows(item);

  if v_total_due <= 0.009 then
    raise exception 'This customer has no outstanding invoice balance.';
  end if;
  if v_amount > v_total_due + 0.009 then
    raise exception 'Payment exceeds the customer outstanding balance.';
  end if;

  -- Optional manual allocations must cover the exact receipt amount and may
  -- not exceed any invoice balance. Otherwise allocate FIFO (oldest first).
  if p_manual_allocations is not null then
    if jsonb_typeof(p_manual_allocations) <> 'array'
       or jsonb_array_length(p_manual_allocations)=0 then
      raise exception 'Manual invoice allocations must be a non-empty array.';
    end if;

    select count(*),count(distinct item->>'invoice_id')
      into v_payment_count,v_distinct_invoice_count
    from jsonb_array_elements(p_manual_allocations) as rows(item);

    if v_payment_count <> v_distinct_invoice_count then
      raise exception 'An invoice can appear only once in manual allocations.';
    end if;

    for v_input in
      select item from jsonb_array_elements(p_manual_allocations) as rows(item)
    loop
      select item into v_open_invoice
      from jsonb_array_elements(v_open_invoices) as rows(item)
      where item->>'invoice_id'=v_input->>'invoice_id'
      limit 1;

      if not found then
        raise exception 'A manual allocation references an invoice that is not outstanding for this customer.';
      end if;

      v_due := public.washdesk_safe_number(v_open_invoice->>'due');
      v_alloc := round(public.washdesk_safe_number(v_input->>'amount'),2);

      if v_alloc <= 0 or v_alloc > v_due + 0.009 then
        raise exception 'A manual allocation must be positive and cannot exceed that invoice balance.';
      end if;

      v_manual_total := v_manual_total + v_alloc;
      v_allocations := v_allocations || jsonb_build_array(jsonb_build_object(
        'invoice_id',v_open_invoice->>'invoice_id',
        'invoice_number',v_open_invoice->>'invoice_number',
        'invoice_date',v_open_invoice->>'invoice_date',
        'amount',v_alloc,
        'previous_invoice_due',v_due,
        'remaining_invoice_due',round(greatest(0,v_due-v_alloc),2)
      ));
    end loop;

    if abs(v_manual_total-v_amount) > 0.009 then
      raise exception 'Manual invoice allocations must add up exactly to the payment amount.';
    end if;
  else
    v_remaining := v_amount;
    for v_open_invoice in
      select item
      from jsonb_array_elements(v_open_invoices) as rows(item)
      order by item->>'invoice_date',item->>'created_at',item->>'invoice_id'
    loop
      exit when v_remaining <= 0.009;
      v_due := public.washdesk_safe_number(v_open_invoice->>'due');
      v_alloc := least(v_due,v_remaining);
      v_alloc := round(v_alloc,2);
      if v_alloc > 0 then
        v_allocations := v_allocations || jsonb_build_array(jsonb_build_object(
          'invoice_id',v_open_invoice->>'invoice_id',
          'invoice_number',v_open_invoice->>'invoice_number',
          'invoice_date',v_open_invoice->>'invoice_date',
          'amount',v_alloc,
          'previous_invoice_due',v_due,
          'remaining_invoice_due',round(greatest(0,v_due-v_alloc),2)
        ));
        v_remaining := round(v_remaining-v_alloc,2);
      end if;
    end loop;
    if v_remaining > 0.009 then
      raise exception 'FIFO allocation could not allocate the complete payment.';
    end if;
  end if;

  v_method_for_invoice := case p_payment_method
    when 'Online / UPI' then 'UPI'
    else p_payment_method
  end;
  v_created_ms := (extract(epoch from clock_timestamp())*1000)::bigint;
  v_payments := coalesce(v_payload->'payments','[]'::jsonb);

  -- Each invoice allocation becomes a normal existing invoice payment row.
  -- This keeps paid(), invoiceDue(), dashboard cash/UPI and reports on their
  -- current source of truth. customerPaymentId groups rows into one receipt.
  for v_open_invoice in
    select item from jsonb_array_elements(v_allocations) as rows(item)
  loop
    v_child_payment_id := gen_random_uuid()::text;
    v_payment_row := jsonb_build_object(
      'id',v_child_payment_id,
      'invoiceId',v_open_invoice->>'invoice_id',
      'date',p_payment_date::text,
      'amount',public.washdesk_safe_number(v_open_invoice->>'amount'),
      'mode',v_method_for_invoice,
      'reference',nullif(btrim(coalesce(p_transaction_reference,'')),''),
      'receivedBy',coalesce(nullif(btrim(p_recorded_by_label),''),'Owner'),
      'payerSource',v_customer_name,
      'remarks',coalesce(nullif(btrim(p_notes),''),'Customer-level outstanding collection'),
      'status','posted',
      'createdAt',v_created_ms,
      'customerId',p_customer_id,
      'customerPaymentId',p_payment_id::text,
      'collectionSource','customer-outstanding',
      'previousOutstanding',v_total_due,
      'remainingOutstanding',round(greatest(0,v_total_due-v_amount),2)
    );
    v_payments := v_payments || jsonb_build_array(v_payment_row);
    v_final_allocations := v_final_allocations || jsonb_build_array(
      v_open_invoice || jsonb_build_object('payment_record_id',v_child_payment_id)
    );
  end loop;

  v_payload := jsonb_set(v_payload,'{payments}',v_payments,true);
  -- paymentEvents is an append-only app audit view. The authoritative
  -- transaction header and allocation JSON are stored in the table below.
  v_payload := jsonb_set(
    v_payload,
    '{paymentEvents}',
    coalesce(v_payload->'paymentEvents','[]'::jsonb) || jsonb_build_array(jsonb_build_object(
      'id',gen_random_uuid()::text,
      'type','customer-payment-collected',
      'paymentId',p_payment_id::text,
      'customerId',p_customer_id,
      'customerName',v_customer_name,
      'amount',v_amount,
      'date',p_payment_date::text,
      'mode',p_payment_method,
      'reference',nullif(btrim(coalesce(p_transaction_reference,'')),''),
      'notes',nullif(btrim(coalesce(p_notes,'')),''),
      'recordedBy',v_auth_user::text,
      'recordedByLabel',coalesce(nullif(btrim(p_recorded_by_label),''),'Owner'),
      'previousOutstanding',v_total_due,
      'remainingOutstanding',round(greatest(0,v_total_due-v_amount),2),
      'allocations',v_final_allocations,
      'idempotencyKey',p_idempotency_key,
      'createdAt',v_created_ms
    )),
    true
  );

  v_canonical := public.washdesk_merge_sync_owner_internal(v_payload);

  insert into public.washdesk_customer_payment_transactions(
    payment_id,workspace_id,owner_user_id,customer_id,customer_name,
    payment_date,amount,payment_method,transaction_reference,notes,
    previous_outstanding,remaining_outstanding,recorded_by,recorded_by_label,
    allocation_details,idempotency_key,status
  ) values (
    p_payment_id,v_workspace_id,v_owner_user,p_customer_id,v_customer_name,
    p_payment_date,v_amount,p_payment_method,
    nullif(btrim(coalesce(p_transaction_reference,'')),''),
    nullif(btrim(coalesce(p_notes,'')),''),
    v_total_due,round(greatest(0,v_total_due-v_amount),2),
    v_auth_user,coalesce(nullif(btrim(p_recorded_by_label),''),'Owner'),
    v_final_allocations,p_idempotency_key,'posted'
  );

  select to_jsonb(t) into v_existing_transaction
  from public.washdesk_customer_payment_transactions t
  where t.payment_id=p_payment_id;

  return jsonb_build_object(
    'ok',true,'duplicate',false,
    'payment_id',p_payment_id,
    'customer_id',p_customer_id,
    'amount',v_amount,
    'previous_outstanding',v_total_due,
    'remaining_outstanding',round(greatest(0,v_total_due-v_amount),2),
    'allocations',v_final_allocations,
    'transaction',v_existing_transaction,
    'payload',v_canonical
  );
end;
$function$;

revoke all on function public.washdesk_collect_customer_payment(uuid,text,numeric,text,date,text,text,text,text,jsonb) from public,anon;
grant execute on function public.washdesk_collect_customer_payment(uuid,text,numeric,text,date,text,text,text,text,jsonb) to authenticated;

create or replace function public.washdesk_reverse_customer_payment(
  p_payment_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path to ''
set statement_timeout to '30s'
set lock_timeout to '12s'
as $function$
declare
  v_auth_user uuid := auth.uid();
  v_owner_user uuid;
  v_transaction public.washdesk_customer_payment_transactions%rowtype;
  v_payload jsonb;
  v_canonical jsonb;
  v_payments jsonb := '[]'::jsonb;
  v_item jsonb;
  v_updated jsonb;
  v_active_count integer := 0;
  v_expected_count integer;
  v_now_ms bigint := (extract(epoch from clock_timestamp())*1000)::bigint;
begin
  if v_auth_user is null then raise exception 'Authentication required.'; end if;
  if length(btrim(coalesce(p_reason,''))) < 5 then
    raise exception 'A reversal reason of at least five characters is required.';
  end if;

  select w.owner_auth_user_id into v_owner_user
  from public.washdesk_workspace_members m
  join public.washdesk_workspaces w on w.id=m.workspace_id
  where m.auth_user_id=v_auth_user and m.role='owner'
  limit 1;

  if v_owner_user is null or v_owner_user <> v_auth_user then
    raise exception 'OWNER_ACCESS_REQUIRED: Only the signed-in Prime Auto Care Owner can reverse a customer payment.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_owner_user::text,0));

  select * into v_transaction
  from public.washdesk_customer_payment_transactions
  where payment_id=p_payment_id and owner_user_id=v_owner_user
  for update;

  if not found then raise exception 'Customer payment transaction was not found.'; end if;

  select payload into v_payload
  from public.washdesk_sync
  where user_id=v_owner_user
  for update;

  if v_transaction.status='reversed' then
    return jsonb_build_object(
      'ok',true,'duplicate',true,'payment_id',p_payment_id,
      'transaction',to_jsonb(v_transaction),'payload',v_payload
    );
  end if;

  select jsonb_array_length(v_transaction.allocation_details)
    into v_expected_count;

  for v_item in
    select item
    from jsonb_array_elements(coalesce(v_payload->'payments','[]'::jsonb)) with ordinality as rows(item,ordinality)
    order by ordinality
  loop
    if v_item->>'customerPaymentId'=p_payment_id::text
       and coalesce(v_item->>'status','posted') <> 'voided'
       and nullif(v_item->>'voidedAt','') is null then
      v_active_count := v_active_count+1;
      v_updated := jsonb_set(v_item,'{status}','"voided"'::jsonb,true);
      v_updated := jsonb_set(v_updated,'{voidedAt}',to_jsonb(v_now_ms),true);
      v_updated := jsonb_set(v_updated,'{voidReason}',to_jsonb(btrim(p_reason)),true);
      v_updated := jsonb_set(v_updated,'{updatedAt}',to_jsonb(v_now_ms),true);
      v_payments := v_payments || jsonb_build_array(v_updated);
    else
      v_payments := v_payments || jsonb_build_array(v_item);
    end if;
  end loop;

  if v_active_count <> v_expected_count then
    raise exception 'Payment allocations no longer match the transaction audit. No reversal was applied; review the invoice payment history.';
  end if;

  v_payload := jsonb_set(v_payload,'{payments}',v_payments,true);
  v_payload := jsonb_set(
    v_payload,'{paymentEvents}',
    coalesce(v_payload->'paymentEvents','[]'::jsonb) || jsonb_build_array(jsonb_build_object(
      'id',gen_random_uuid()::text,
      'type','customer-payment-reversed',
      'paymentId',p_payment_id::text,
      'reason',btrim(p_reason),
      'actor',v_auth_user::text,
      'createdAt',v_now_ms
    )),true
  );

  v_canonical := public.washdesk_merge_sync_owner_internal(v_payload);

  update public.washdesk_customer_payment_transactions
  set status='reversed',reversal_reason=btrim(p_reason),
      reversed_at=now(),reversed_by=v_auth_user
  where payment_id=p_payment_id and owner_user_id=v_owner_user;

  select to_jsonb(t) into v_updated
  from public.washdesk_customer_payment_transactions t
  where t.payment_id=p_payment_id;

  return jsonb_build_object(
    'ok',true,'duplicate',false,'payment_id',p_payment_id,
    'transaction',v_updated,'payload',v_canonical
  );
end;
$function$;

revoke all on function public.washdesk_reverse_customer_payment(uuid,text) from public,anon;
grant execute on function public.washdesk_reverse_customer_payment(uuid,text) to authenticated;

commit;
 then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: verified Owner Cloud Backup SHA-256 is missing or invalid.';
  end if;
  if coalesce(v_staging_sha, '') !~ '^[A-Fa-f0-9]{64}
  payment_id uuid primary key,
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete restrict,
  owner_user_id uuid not null references auth.users(id) on delete restrict,
  customer_id text not null,
  customer_name text not null,
  payment_date date not null,
  amount numeric(14,2) not null check (amount > 0),
  payment_method text not null
    check (payment_method in ('Cash','Online / UPI','Bank Transfer','Other')),
  transaction_reference text,
  notes text,
  previous_outstanding numeric(14,2) not null check (previous_outstanding >= 0),
  remaining_outstanding numeric(14,2) not null check (remaining_outstanding >= 0),
  recorded_by uuid not null references auth.users(id) on delete restrict,
  recorded_by_label text not null,
  allocation_details jsonb not null check (jsonb_typeof(allocation_details) = 'array'),
  idempotency_key text not null check (length(btrim(idempotency_key)) between 16 and 128),
  status text not null default 'posted' check (status in ('posted','reversed')),
  reversal_reason text,
  reversed_at timestamptz,
  reversed_by uuid references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint washdesk_customer_payment_idempotency_key
    unique (owner_user_id,idempotency_key)
);

create index if not exists washdesk_customer_payment_customer_history_idx
  on public.washdesk_customer_payment_transactions(workspace_id,customer_id,payment_date desc,created_at desc);
create index if not exists washdesk_customer_payment_owner_history_idx
  on public.washdesk_customer_payment_transactions(owner_user_id,created_at desc);

alter table public.washdesk_customer_payment_transactions enable row level security;
revoke all on table public.washdesk_customer_payment_transactions from public,anon;
grant select on table public.washdesk_customer_payment_transactions to authenticated;

drop policy if exists washdesk_customer_payment_owner_read
  on public.washdesk_customer_payment_transactions;
create policy washdesk_customer_payment_owner_read
on public.washdesk_customer_payment_transactions
for select
to authenticated
using (
  owner_user_id = (select auth.uid())
  and exists (
    select 1
    from public.washdesk_workspace_members m
    where m.workspace_id = washdesk_customer_payment_transactions.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
);

create or replace function public.washdesk_collect_customer_payment(
  p_payment_id uuid,
  p_customer_id text,
  p_amount numeric,
  p_payment_method text,
  p_payment_date date,
  p_transaction_reference text,
  p_notes text,
  p_recorded_by_label text,
  p_idempotency_key text,
  p_manual_allocations jsonb default null
)
returns jsonb
language plpgsql
security definer
set search_path to ''
set statement_timeout to '30s'
set lock_timeout to '12s'
as $function$
declare
  v_auth_user uuid := auth.uid();
  v_owner_user uuid;
  v_workspace_id uuid;
  v_payload jsonb;
  v_canonical jsonb;
  v_customer_name text;
  v_open_invoices jsonb := '[]'::jsonb;
  v_total_due numeric(14,2) := 0;
  v_amount numeric(14,2);
  v_remaining numeric(14,2);
  v_manual_total numeric(14,2) := 0;
  v_allocations jsonb := '[]'::jsonb;
  v_final_allocations jsonb := '[]'::jsonb;
  v_payments jsonb;
  v_open_invoice jsonb;
  v_input jsonb;
  v_alloc numeric(14,2);
  v_due numeric(14,2);
  v_child_payment_id text;
  v_payment_row jsonb;
  v_method_for_invoice text;
  v_created_ms bigint;
  v_existing_payment_id uuid;
  v_existing_transaction jsonb;
  v_payment_count integer;
  v_distinct_invoice_count integer;
begin
  if v_auth_user is null then
    raise exception 'Authentication required.';
  end if;

  select w.owner_auth_user_id,w.id
    into v_owner_user,v_workspace_id
  from public.washdesk_workspace_members m
  join public.washdesk_workspaces w on w.id=m.workspace_id
  where m.auth_user_id=v_auth_user and m.role='owner'
  limit 1;

  if v_owner_user is null or v_owner_user <> v_auth_user then
    raise exception 'OWNER_ACCESS_REQUIRED: Only the signed-in Prime Auto Care Owner can collect customer payments.';
  end if;

  if p_payment_id is null
     or nullif(btrim(coalesce(p_customer_id,'')),'') is null
     or nullif(btrim(coalesce(p_idempotency_key,'')),'') is null
     or length(btrim(p_idempotency_key)) < 16
     or length(btrim(p_idempotency_key)) > 128
     or p_amount is null
     or p_payment_method is null
     or length(coalesce(p_transaction_reference,'')) > 120
     or length(coalesce(p_notes,'')) > 500
     or length(coalesce(p_recorded_by_label,'')) > 100
     or p_payment_date is null
     or p_payment_date > (now() at time zone 'Asia/Kolkata')::date then
    raise exception 'A valid customer, payment ID, idempotency key and non-future payment date are required.';
  end if;

  if p_payment_method not in ('Cash','Online / UPI','Bank Transfer','Other') then
    raise exception 'Unsupported payment method.';
  end if;
  if coalesce(p_amount::text,'') in ('NaN','Infinity','-Infinity') then
    raise exception 'Payment amount must be a finite currency value.';
  end if;
  v_amount := round(p_amount,2);
  if v_amount <= 0 then
    raise exception 'Payment amount must be greater than zero.';
  end if;

  -- Serialize against invoice commits and other customer-level collections
  -- for the same canonical Owner snapshot.
  perform pg_advisory_xact_lock(hashtextextended(v_owner_user::text,0));

  select payment_id into v_existing_payment_id
  from public.washdesk_customer_payment_transactions
  where owner_user_id=v_owner_user and idempotency_key=p_idempotency_key
  for update;

  if found then
    select payload into v_payload
    from public.washdesk_sync
    where user_id=v_owner_user;
    select to_jsonb(t) into v_existing_transaction
    from public.washdesk_customer_payment_transactions t
    where t.payment_id=v_existing_payment_id;
    return jsonb_build_object(
      'ok',true,'duplicate',true,
      'payment_id',v_existing_payment_id,
      'transaction',v_existing_transaction,
      'payload',v_payload
    );
  end if;

  select payload into v_payload
  from public.washdesk_sync
  where user_id=v_owner_user
  for update;

  if not found or jsonb_typeof(v_payload->'invoices') <> 'array'
     or jsonb_typeof(v_payload->'payments') <> 'array'
     or jsonb_typeof(v_payload->'customers') <> 'array' then
    raise exception 'The canonical Owner business snapshot is incomplete. Refresh cloud sync before collecting payment.';
  end if;

  select item->>'name' into v_customer_name
  from jsonb_array_elements(v_payload->'customers') as customers(item)
  where item->>'id'=p_customer_id
  limit 1;

  if v_customer_name is null then
    raise exception 'The selected customer does not exist in the canonical Owner snapshot.';
  end if;

  -- Build the current due list from invoice totals minus active existing
  -- payment rows. Cancelled and complimentary invoices are never allocated.
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'invoice_id',invoice_id,
        'invoice_number',invoice_number,
        'invoice_date',invoice_date,
        'created_at',created_at,
        'due',due_amount
      )
      order by invoice_date,created_at,invoice_id
    ),
    '[]'::jsonb
  )
  into v_open_invoices
  from (
    select
      inv.item->>'id' as invoice_id,
      coalesce(inv.item->>'number','') as invoice_number,
      coalesce(inv.item->>'date','') as invoice_date,
      coalesce(inv.item->>'createdAt','0') as created_at,
      round(greatest(
        0,
        public.washdesk_safe_number(inv.item->>'grandTotal')
        - coalesce((
          select sum(public.washdesk_safe_number(pay.item->>'amount'))
          from jsonb_array_elements(v_payload->'payments') as pay(item)
          where pay.item->>'invoiceId'=inv.item->>'id'
            and coalesce(pay.item->>'status','posted') <> 'voided'
            and nullif(pay.item->>'voidedAt','') is null
        ),0)
      ),2) as due_amount
    from jsonb_array_elements(v_payload->'invoices') as inv(item)
    where inv.item->>'customerId'=p_customer_id
      and coalesce((inv.item->>'cancelled')::boolean,false)=false
      and coalesce((inv.item->>'complimentary')::boolean,false)=false
  ) open_rows
  where due_amount > 0.009;

  select coalesce(sum(public.washdesk_safe_number(item->>'due')),0)
    into v_total_due
  from jsonb_array_elements(v_open_invoices) as rows(item);

  if v_total_due <= 0.009 then
    raise exception 'This customer has no outstanding invoice balance.';
  end if;
  if v_amount > v_total_due + 0.009 then
    raise exception 'Payment exceeds the customer outstanding balance.';
  end if;

  -- Optional manual allocations must cover the exact receipt amount and may
  -- not exceed any invoice balance. Otherwise allocate FIFO (oldest first).
  if p_manual_allocations is not null then
    if jsonb_typeof(p_manual_allocations) <> 'array'
       or jsonb_array_length(p_manual_allocations)=0 then
      raise exception 'Manual invoice allocations must be a non-empty array.';
    end if;

    select count(*),count(distinct item->>'invoice_id')
      into v_payment_count,v_distinct_invoice_count
    from jsonb_array_elements(p_manual_allocations) as rows(item);

    if v_payment_count <> v_distinct_invoice_count then
      raise exception 'An invoice can appear only once in manual allocations.';
    end if;

    for v_input in
      select item from jsonb_array_elements(p_manual_allocations) as rows(item)
    loop
      select item into v_open_invoice
      from jsonb_array_elements(v_open_invoices) as rows(item)
      where item->>'invoice_id'=v_input->>'invoice_id'
      limit 1;

      if not found then
        raise exception 'A manual allocation references an invoice that is not outstanding for this customer.';
      end if;

      v_due := public.washdesk_safe_number(v_open_invoice->>'due');
      v_alloc := round(public.washdesk_safe_number(v_input->>'amount'),2);

      if v_alloc <= 0 or v_alloc > v_due + 0.009 then
        raise exception 'A manual allocation must be positive and cannot exceed that invoice balance.';
      end if;

      v_manual_total := v_manual_total + v_alloc;
      v_allocations := v_allocations || jsonb_build_array(jsonb_build_object(
        'invoice_id',v_open_invoice->>'invoice_id',
        'invoice_number',v_open_invoice->>'invoice_number',
        'invoice_date',v_open_invoice->>'invoice_date',
        'amount',v_alloc,
        'previous_invoice_due',v_due,
        'remaining_invoice_due',round(greatest(0,v_due-v_alloc),2)
      ));
    end loop;

    if abs(v_manual_total-v_amount) > 0.009 then
      raise exception 'Manual invoice allocations must add up exactly to the payment amount.';
    end if;
  else
    v_remaining := v_amount;
    for v_open_invoice in
      select item
      from jsonb_array_elements(v_open_invoices) as rows(item)
      order by item->>'invoice_date',item->>'created_at',item->>'invoice_id'
    loop
      exit when v_remaining <= 0.009;
      v_due := public.washdesk_safe_number(v_open_invoice->>'due');
      v_alloc := least(v_due,v_remaining);
      v_alloc := round(v_alloc,2);
      if v_alloc > 0 then
        v_allocations := v_allocations || jsonb_build_array(jsonb_build_object(
          'invoice_id',v_open_invoice->>'invoice_id',
          'invoice_number',v_open_invoice->>'invoice_number',
          'invoice_date',v_open_invoice->>'invoice_date',
          'amount',v_alloc,
          'previous_invoice_due',v_due,
          'remaining_invoice_due',round(greatest(0,v_due-v_alloc),2)
        ));
        v_remaining := round(v_remaining-v_alloc,2);
      end if;
    end loop;
    if v_remaining > 0.009 then
      raise exception 'FIFO allocation could not allocate the complete payment.';
    end if;
  end if;

  v_method_for_invoice := case p_payment_method
    when 'Online / UPI' then 'UPI'
    else p_payment_method
  end;
  v_created_ms := (extract(epoch from clock_timestamp())*1000)::bigint;
  v_payments := coalesce(v_payload->'payments','[]'::jsonb);

  -- Each invoice allocation becomes a normal existing invoice payment row.
  -- This keeps paid(), invoiceDue(), dashboard cash/UPI and reports on their
  -- current source of truth. customerPaymentId groups rows into one receipt.
  for v_open_invoice in
    select item from jsonb_array_elements(v_allocations) as rows(item)
  loop
    v_child_payment_id := gen_random_uuid()::text;
    v_payment_row := jsonb_build_object(
      'id',v_child_payment_id,
      'invoiceId',v_open_invoice->>'invoice_id',
      'date',p_payment_date::text,
      'amount',public.washdesk_safe_number(v_open_invoice->>'amount'),
      'mode',v_method_for_invoice,
      'reference',nullif(btrim(coalesce(p_transaction_reference,'')),''),
      'receivedBy',coalesce(nullif(btrim(p_recorded_by_label),''),'Owner'),
      'payerSource',v_customer_name,
      'remarks',coalesce(nullif(btrim(p_notes),''),'Customer-level outstanding collection'),
      'status','posted',
      'createdAt',v_created_ms,
      'customerId',p_customer_id,
      'customerPaymentId',p_payment_id::text,
      'collectionSource','customer-outstanding',
      'previousOutstanding',v_total_due,
      'remainingOutstanding',round(greatest(0,v_total_due-v_amount),2)
    );
    v_payments := v_payments || jsonb_build_array(v_payment_row);
    v_final_allocations := v_final_allocations || jsonb_build_array(
      v_open_invoice || jsonb_build_object('payment_record_id',v_child_payment_id)
    );
  end loop;

  v_payload := jsonb_set(v_payload,'{payments}',v_payments,true);
  -- paymentEvents is an append-only app audit view. The authoritative
  -- transaction header and allocation JSON are stored in the table below.
  v_payload := jsonb_set(
    v_payload,
    '{paymentEvents}',
    coalesce(v_payload->'paymentEvents','[]'::jsonb) || jsonb_build_array(jsonb_build_object(
      'id',gen_random_uuid()::text,
      'type','customer-payment-collected',
      'paymentId',p_payment_id::text,
      'customerId',p_customer_id,
      'customerName',v_customer_name,
      'amount',v_amount,
      'date',p_payment_date::text,
      'mode',p_payment_method,
      'reference',nullif(btrim(coalesce(p_transaction_reference,'')),''),
      'notes',nullif(btrim(coalesce(p_notes,'')),''),
      'recordedBy',v_auth_user::text,
      'recordedByLabel',coalesce(nullif(btrim(p_recorded_by_label),''),'Owner'),
      'previousOutstanding',v_total_due,
      'remainingOutstanding',round(greatest(0,v_total_due-v_amount),2),
      'allocations',v_final_allocations,
      'idempotencyKey',p_idempotency_key,
      'createdAt',v_created_ms
    )),
    true
  );

  v_canonical := public.washdesk_merge_sync_owner_internal(v_payload);

  insert into public.washdesk_customer_payment_transactions(
    payment_id,workspace_id,owner_user_id,customer_id,customer_name,
    payment_date,amount,payment_method,transaction_reference,notes,
    previous_outstanding,remaining_outstanding,recorded_by,recorded_by_label,
    allocation_details,idempotency_key,status
  ) values (
    p_payment_id,v_workspace_id,v_owner_user,p_customer_id,v_customer_name,
    p_payment_date,v_amount,p_payment_method,
    nullif(btrim(coalesce(p_transaction_reference,'')),''),
    nullif(btrim(coalesce(p_notes,'')),''),
    v_total_due,round(greatest(0,v_total_due-v_amount),2),
    v_auth_user,coalesce(nullif(btrim(p_recorded_by_label),''),'Owner'),
    v_final_allocations,p_idempotency_key,'posted'
  );

  select to_jsonb(t) into v_existing_transaction
  from public.washdesk_customer_payment_transactions t
  where t.payment_id=p_payment_id;

  return jsonb_build_object(
    'ok',true,'duplicate',false,
    'payment_id',p_payment_id,
    'customer_id',p_customer_id,
    'amount',v_amount,
    'previous_outstanding',v_total_due,
    'remaining_outstanding',round(greatest(0,v_total_due-v_amount),2),
    'allocations',v_final_allocations,
    'transaction',v_existing_transaction,
    'payload',v_canonical
  );
end;
$function$;

revoke all on function public.washdesk_collect_customer_payment(uuid,text,numeric,text,date,text,text,text,text,jsonb) from public,anon;
grant execute on function public.washdesk_collect_customer_payment(uuid,text,numeric,text,date,text,text,text,text,jsonb) to authenticated;

create or replace function public.washdesk_reverse_customer_payment(
  p_payment_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path to ''
set statement_timeout to '30s'
set lock_timeout to '12s'
as $function$
declare
  v_auth_user uuid := auth.uid();
  v_owner_user uuid;
  v_transaction public.washdesk_customer_payment_transactions%rowtype;
  v_payload jsonb;
  v_canonical jsonb;
  v_payments jsonb := '[]'::jsonb;
  v_item jsonb;
  v_updated jsonb;
  v_active_count integer := 0;
  v_expected_count integer;
  v_now_ms bigint := (extract(epoch from clock_timestamp())*1000)::bigint;
begin
  if v_auth_user is null then raise exception 'Authentication required.'; end if;
  if length(btrim(coalesce(p_reason,''))) < 5 then
    raise exception 'A reversal reason of at least five characters is required.';
  end if;

  select w.owner_auth_user_id into v_owner_user
  from public.washdesk_workspace_members m
  join public.washdesk_workspaces w on w.id=m.workspace_id
  where m.auth_user_id=v_auth_user and m.role='owner'
  limit 1;

  if v_owner_user is null or v_owner_user <> v_auth_user then
    raise exception 'OWNER_ACCESS_REQUIRED: Only the signed-in Prime Auto Care Owner can reverse a customer payment.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_owner_user::text,0));

  select * into v_transaction
  from public.washdesk_customer_payment_transactions
  where payment_id=p_payment_id and owner_user_id=v_owner_user
  for update;

  if not found then raise exception 'Customer payment transaction was not found.'; end if;

  select payload into v_payload
  from public.washdesk_sync
  where user_id=v_owner_user
  for update;

  if v_transaction.status='reversed' then
    return jsonb_build_object(
      'ok',true,'duplicate',true,'payment_id',p_payment_id,
      'transaction',to_jsonb(v_transaction),'payload',v_payload
    );
  end if;

  select jsonb_array_length(v_transaction.allocation_details)
    into v_expected_count;

  for v_item in
    select item
    from jsonb_array_elements(coalesce(v_payload->'payments','[]'::jsonb)) with ordinality as rows(item,ordinality)
    order by ordinality
  loop
    if v_item->>'customerPaymentId'=p_payment_id::text
       and coalesce(v_item->>'status','posted') <> 'voided'
       and nullif(v_item->>'voidedAt','') is null then
      v_active_count := v_active_count+1;
      v_updated := jsonb_set(v_item,'{status}','"voided"'::jsonb,true);
      v_updated := jsonb_set(v_updated,'{voidedAt}',to_jsonb(v_now_ms),true);
      v_updated := jsonb_set(v_updated,'{voidReason}',to_jsonb(btrim(p_reason)),true);
      v_updated := jsonb_set(v_updated,'{updatedAt}',to_jsonb(v_now_ms),true);
      v_payments := v_payments || jsonb_build_array(v_updated);
    else
      v_payments := v_payments || jsonb_build_array(v_item);
    end if;
  end loop;

  if v_active_count <> v_expected_count then
    raise exception 'Payment allocations no longer match the transaction audit. No reversal was applied; review the invoice payment history.';
  end if;

  v_payload := jsonb_set(v_payload,'{payments}',v_payments,true);
  v_payload := jsonb_set(
    v_payload,'{paymentEvents}',
    coalesce(v_payload->'paymentEvents','[]'::jsonb) || jsonb_build_array(jsonb_build_object(
      'id',gen_random_uuid()::text,
      'type','customer-payment-reversed',
      'paymentId',p_payment_id::text,
      'reason',btrim(p_reason),
      'actor',v_auth_user::text,
      'createdAt',v_now_ms
    )),true
  );

  v_canonical := public.washdesk_merge_sync_owner_internal(v_payload);

  update public.washdesk_customer_payment_transactions
  set status='reversed',reversal_reason=btrim(p_reason),
      reversed_at=now(),reversed_by=v_auth_user
  where payment_id=p_payment_id and owner_user_id=v_owner_user;

  select to_jsonb(t) into v_updated
  from public.washdesk_customer_payment_transactions t
  where t.payment_id=p_payment_id;

  return jsonb_build_object(
    'ok',true,'duplicate',false,'payment_id',p_payment_id,
    'transaction',v_updated,'payload',v_canonical
  );
end;
$function$;

revoke all on function public.washdesk_reverse_customer_payment(uuid,text) from public,anon;
grant execute on function public.washdesk_reverse_customer_payment(uuid,text) to authenticated;

commit;
 then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: isolated staging validation SHA-256 is missing or invalid.';
  end if;
  if upper(coalesce(v_restore_verified, '')) <> 'YES' then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: isolated backup restore rehearsal is not marked verified.';
  end if;
  if length(btrim(coalesce(v_owner_approval, ''))) < 8
     or upper(btrim(coalesce(v_owner_approval, ''))) in ('REQUIRED', 'PENDING', 'NOT APPROVED') then
    raise exception 'PAC_RELEASE_GATE_BLOCKED: explicit Owner approval reference is missing.';
  end if;
end
$release_gate$;

create table if not exists public.washdesk_customer_payment_transactions (
  payment_id uuid primary key,
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete restrict,
  owner_user_id uuid not null references auth.users(id) on delete restrict,
  customer_id text not null,
  customer_name text not null,
  payment_date date not null,
  amount numeric(14,2) not null check (amount > 0),
  payment_method text not null
    check (payment_method in ('Cash','Online / UPI','Bank Transfer','Other')),
  transaction_reference text,
  notes text,
  previous_outstanding numeric(14,2) not null check (previous_outstanding >= 0),
  remaining_outstanding numeric(14,2) not null check (remaining_outstanding >= 0),
  recorded_by uuid not null references auth.users(id) on delete restrict,
  recorded_by_label text not null,
  allocation_details jsonb not null check (jsonb_typeof(allocation_details) = 'array'),
  idempotency_key text not null check (length(btrim(idempotency_key)) between 16 and 128),
  status text not null default 'posted' check (status in ('posted','reversed')),
  reversal_reason text,
  reversed_at timestamptz,
  reversed_by uuid references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint washdesk_customer_payment_idempotency_key
    unique (owner_user_id,idempotency_key)
);

create index if not exists washdesk_customer_payment_customer_history_idx
  on public.washdesk_customer_payment_transactions(workspace_id,customer_id,payment_date desc,created_at desc);
create index if not exists washdesk_customer_payment_owner_history_idx
  on public.washdesk_customer_payment_transactions(owner_user_id,created_at desc);

alter table public.washdesk_customer_payment_transactions enable row level security;
revoke all on table public.washdesk_customer_payment_transactions from public,anon;
grant select on table public.washdesk_customer_payment_transactions to authenticated;

drop policy if exists washdesk_customer_payment_owner_read
  on public.washdesk_customer_payment_transactions;
create policy washdesk_customer_payment_owner_read
on public.washdesk_customer_payment_transactions
for select
to authenticated
using (
  owner_user_id = (select auth.uid())
  and exists (
    select 1
    from public.washdesk_workspace_members m
    where m.workspace_id = washdesk_customer_payment_transactions.workspace_id
      and m.auth_user_id = (select auth.uid())
      and m.role = 'owner'
  )
);

create or replace function public.washdesk_collect_customer_payment(
  p_payment_id uuid,
  p_customer_id text,
  p_amount numeric,
  p_payment_method text,
  p_payment_date date,
  p_transaction_reference text,
  p_notes text,
  p_recorded_by_label text,
  p_idempotency_key text,
  p_manual_allocations jsonb default null
)
returns jsonb
language plpgsql
security definer
set search_path to ''
set statement_timeout to '30s'
set lock_timeout to '12s'
as $function$
declare
  v_auth_user uuid := auth.uid();
  v_owner_user uuid;
  v_workspace_id uuid;
  v_payload jsonb;
  v_canonical jsonb;
  v_customer_name text;
  v_open_invoices jsonb := '[]'::jsonb;
  v_total_due numeric(14,2) := 0;
  v_amount numeric(14,2);
  v_remaining numeric(14,2);
  v_manual_total numeric(14,2) := 0;
  v_allocations jsonb := '[]'::jsonb;
  v_final_allocations jsonb := '[]'::jsonb;
  v_payments jsonb;
  v_open_invoice jsonb;
  v_input jsonb;
  v_alloc numeric(14,2);
  v_due numeric(14,2);
  v_child_payment_id text;
  v_payment_row jsonb;
  v_method_for_invoice text;
  v_created_ms bigint;
  v_existing_payment_id uuid;
  v_existing_transaction jsonb;
  v_payment_count integer;
  v_distinct_invoice_count integer;
begin
  if v_auth_user is null then
    raise exception 'Authentication required.';
  end if;

  select w.owner_auth_user_id,w.id
    into v_owner_user,v_workspace_id
  from public.washdesk_workspace_members m
  join public.washdesk_workspaces w on w.id=m.workspace_id
  where m.auth_user_id=v_auth_user and m.role='owner'
  limit 1;

  if v_owner_user is null or v_owner_user <> v_auth_user then
    raise exception 'OWNER_ACCESS_REQUIRED: Only the signed-in Prime Auto Care Owner can collect customer payments.';
  end if;

  if p_payment_id is null
     or nullif(btrim(coalesce(p_customer_id,'')),'') is null
     or nullif(btrim(coalesce(p_idempotency_key,'')),'') is null
     or length(btrim(p_idempotency_key)) < 16
     or length(btrim(p_idempotency_key)) > 128
     or p_amount is null
     or p_payment_method is null
     or length(coalesce(p_transaction_reference,'')) > 120
     or length(coalesce(p_notes,'')) > 500
     or length(coalesce(p_recorded_by_label,'')) > 100
     or p_payment_date is null
     or p_payment_date > (now() at time zone 'Asia/Kolkata')::date then
    raise exception 'A valid customer, payment ID, idempotency key and non-future payment date are required.';
  end if;

  if p_payment_method not in ('Cash','Online / UPI','Bank Transfer','Other') then
    raise exception 'Unsupported payment method.';
  end if;
  if coalesce(p_amount::text,'') in ('NaN','Infinity','-Infinity') then
    raise exception 'Payment amount must be a finite currency value.';
  end if;
  v_amount := round(p_amount,2);
  if v_amount <= 0 then
    raise exception 'Payment amount must be greater than zero.';
  end if;

  -- Serialize against invoice commits and other customer-level collections
  -- for the same canonical Owner snapshot.
  perform pg_advisory_xact_lock(hashtextextended(v_owner_user::text,0));

  select payment_id into v_existing_payment_id
  from public.washdesk_customer_payment_transactions
  where owner_user_id=v_owner_user and idempotency_key=p_idempotency_key
  for update;

  if found then
    select payload into v_payload
    from public.washdesk_sync
    where user_id=v_owner_user;
    select to_jsonb(t) into v_existing_transaction
    from public.washdesk_customer_payment_transactions t
    where t.payment_id=v_existing_payment_id;
    return jsonb_build_object(
      'ok',true,'duplicate',true,
      'payment_id',v_existing_payment_id,
      'transaction',v_existing_transaction,
      'payload',v_payload
    );
  end if;

  select payload into v_payload
  from public.washdesk_sync
  where user_id=v_owner_user
  for update;

  if not found or jsonb_typeof(v_payload->'invoices') <> 'array'
     or jsonb_typeof(v_payload->'payments') <> 'array'
     or jsonb_typeof(v_payload->'customers') <> 'array' then
    raise exception 'The canonical Owner business snapshot is incomplete. Refresh cloud sync before collecting payment.';
  end if;

  select item->>'name' into v_customer_name
  from jsonb_array_elements(v_payload->'customers') as customers(item)
  where item->>'id'=p_customer_id
  limit 1;

  if v_customer_name is null then
    raise exception 'The selected customer does not exist in the canonical Owner snapshot.';
  end if;

  -- Build the current due list from invoice totals minus active existing
  -- payment rows. Cancelled and complimentary invoices are never allocated.
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'invoice_id',invoice_id,
        'invoice_number',invoice_number,
        'invoice_date',invoice_date,
        'created_at',created_at,
        'due',due_amount
      )
      order by invoice_date,created_at,invoice_id
    ),
    '[]'::jsonb
  )
  into v_open_invoices
  from (
    select
      inv.item->>'id' as invoice_id,
      coalesce(inv.item->>'number','') as invoice_number,
      coalesce(inv.item->>'date','') as invoice_date,
      coalesce(inv.item->>'createdAt','0') as created_at,
      round(greatest(
        0,
        public.washdesk_safe_number(inv.item->>'grandTotal')
        - coalesce((
          select sum(public.washdesk_safe_number(pay.item->>'amount'))
          from jsonb_array_elements(v_payload->'payments') as pay(item)
          where pay.item->>'invoiceId'=inv.item->>'id'
            and coalesce(pay.item->>'status','posted') <> 'voided'
            and nullif(pay.item->>'voidedAt','') is null
        ),0)
      ),2) as due_amount
    from jsonb_array_elements(v_payload->'invoices') as inv(item)
    where inv.item->>'customerId'=p_customer_id
      and coalesce((inv.item->>'cancelled')::boolean,false)=false
      and coalesce((inv.item->>'complimentary')::boolean,false)=false
  ) open_rows
  where due_amount > 0.009;

  select coalesce(sum(public.washdesk_safe_number(item->>'due')),0)
    into v_total_due
  from jsonb_array_elements(v_open_invoices) as rows(item);

  if v_total_due <= 0.009 then
    raise exception 'This customer has no outstanding invoice balance.';
  end if;
  if v_amount > v_total_due + 0.009 then
    raise exception 'Payment exceeds the customer outstanding balance.';
  end if;

  -- Optional manual allocations must cover the exact receipt amount and may
  -- not exceed any invoice balance. Otherwise allocate FIFO (oldest first).
  if p_manual_allocations is not null then
    if jsonb_typeof(p_manual_allocations) <> 'array'
       or jsonb_array_length(p_manual_allocations)=0 then
      raise exception 'Manual invoice allocations must be a non-empty array.';
    end if;

    select count(*),count(distinct item->>'invoice_id')
      into v_payment_count,v_distinct_invoice_count
    from jsonb_array_elements(p_manual_allocations) as rows(item);

    if v_payment_count <> v_distinct_invoice_count then
      raise exception 'An invoice can appear only once in manual allocations.';
    end if;

    for v_input in
      select item from jsonb_array_elements(p_manual_allocations) as rows(item)
    loop
      select item into v_open_invoice
      from jsonb_array_elements(v_open_invoices) as rows(item)
      where item->>'invoice_id'=v_input->>'invoice_id'
      limit 1;

      if not found then
        raise exception 'A manual allocation references an invoice that is not outstanding for this customer.';
      end if;

      v_due := public.washdesk_safe_number(v_open_invoice->>'due');
      v_alloc := round(public.washdesk_safe_number(v_input->>'amount'),2);

      if v_alloc <= 0 or v_alloc > v_due + 0.009 then
        raise exception 'A manual allocation must be positive and cannot exceed that invoice balance.';
      end if;

      v_manual_total := v_manual_total + v_alloc;
      v_allocations := v_allocations || jsonb_build_array(jsonb_build_object(
        'invoice_id',v_open_invoice->>'invoice_id',
        'invoice_number',v_open_invoice->>'invoice_number',
        'invoice_date',v_open_invoice->>'invoice_date',
        'amount',v_alloc,
        'previous_invoice_due',v_due,
        'remaining_invoice_due',round(greatest(0,v_due-v_alloc),2)
      ));
    end loop;

    if abs(v_manual_total-v_amount) > 0.009 then
      raise exception 'Manual invoice allocations must add up exactly to the payment amount.';
    end if;
  else
    v_remaining := v_amount;
    for v_open_invoice in
      select item
      from jsonb_array_elements(v_open_invoices) as rows(item)
      order by item->>'invoice_date',item->>'created_at',item->>'invoice_id'
    loop
      exit when v_remaining <= 0.009;
      v_due := public.washdesk_safe_number(v_open_invoice->>'due');
      v_alloc := least(v_due,v_remaining);
      v_alloc := round(v_alloc,2);
      if v_alloc > 0 then
        v_allocations := v_allocations || jsonb_build_array(jsonb_build_object(
          'invoice_id',v_open_invoice->>'invoice_id',
          'invoice_number',v_open_invoice->>'invoice_number',
          'invoice_date',v_open_invoice->>'invoice_date',
          'amount',v_alloc,
          'previous_invoice_due',v_due,
          'remaining_invoice_due',round(greatest(0,v_due-v_alloc),2)
        ));
        v_remaining := round(v_remaining-v_alloc,2);
      end if;
    end loop;
    if v_remaining > 0.009 then
      raise exception 'FIFO allocation could not allocate the complete payment.';
    end if;
  end if;

  v_method_for_invoice := case p_payment_method
    when 'Online / UPI' then 'UPI'
    else p_payment_method
  end;
  v_created_ms := (extract(epoch from clock_timestamp())*1000)::bigint;
  v_payments := coalesce(v_payload->'payments','[]'::jsonb);

  -- Each invoice allocation becomes a normal existing invoice payment row.
  -- This keeps paid(), invoiceDue(), dashboard cash/UPI and reports on their
  -- current source of truth. customerPaymentId groups rows into one receipt.
  for v_open_invoice in
    select item from jsonb_array_elements(v_allocations) as rows(item)
  loop
    v_child_payment_id := gen_random_uuid()::text;
    v_payment_row := jsonb_build_object(
      'id',v_child_payment_id,
      'invoiceId',v_open_invoice->>'invoice_id',
      'date',p_payment_date::text,
      'amount',public.washdesk_safe_number(v_open_invoice->>'amount'),
      'mode',v_method_for_invoice,
      'reference',nullif(btrim(coalesce(p_transaction_reference,'')),''),
      'receivedBy',coalesce(nullif(btrim(p_recorded_by_label),''),'Owner'),
      'payerSource',v_customer_name,
      'remarks',coalesce(nullif(btrim(p_notes),''),'Customer-level outstanding collection'),
      'status','posted',
      'createdAt',v_created_ms,
      'customerId',p_customer_id,
      'customerPaymentId',p_payment_id::text,
      'collectionSource','customer-outstanding',
      'previousOutstanding',v_total_due,
      'remainingOutstanding',round(greatest(0,v_total_due-v_amount),2)
    );
    v_payments := v_payments || jsonb_build_array(v_payment_row);
    v_final_allocations := v_final_allocations || jsonb_build_array(
      v_open_invoice || jsonb_build_object('payment_record_id',v_child_payment_id)
    );
  end loop;

  v_payload := jsonb_set(v_payload,'{payments}',v_payments,true);
  -- paymentEvents is an append-only app audit view. The authoritative
  -- transaction header and allocation JSON are stored in the table below.
  v_payload := jsonb_set(
    v_payload,
    '{paymentEvents}',
    coalesce(v_payload->'paymentEvents','[]'::jsonb) || jsonb_build_array(jsonb_build_object(
      'id',gen_random_uuid()::text,
      'type','customer-payment-collected',
      'paymentId',p_payment_id::text,
      'customerId',p_customer_id,
      'customerName',v_customer_name,
      'amount',v_amount,
      'date',p_payment_date::text,
      'mode',p_payment_method,
      'reference',nullif(btrim(coalesce(p_transaction_reference,'')),''),
      'notes',nullif(btrim(coalesce(p_notes,'')),''),
      'recordedBy',v_auth_user::text,
      'recordedByLabel',coalesce(nullif(btrim(p_recorded_by_label),''),'Owner'),
      'previousOutstanding',v_total_due,
      'remainingOutstanding',round(greatest(0,v_total_due-v_amount),2),
      'allocations',v_final_allocations,
      'idempotencyKey',p_idempotency_key,
      'createdAt',v_created_ms
    )),
    true
  );

  v_canonical := public.washdesk_merge_sync_owner_internal(v_payload);

  insert into public.washdesk_customer_payment_transactions(
    payment_id,workspace_id,owner_user_id,customer_id,customer_name,
    payment_date,amount,payment_method,transaction_reference,notes,
    previous_outstanding,remaining_outstanding,recorded_by,recorded_by_label,
    allocation_details,idempotency_key,status
  ) values (
    p_payment_id,v_workspace_id,v_owner_user,p_customer_id,v_customer_name,
    p_payment_date,v_amount,p_payment_method,
    nullif(btrim(coalesce(p_transaction_reference,'')),''),
    nullif(btrim(coalesce(p_notes,'')),''),
    v_total_due,round(greatest(0,v_total_due-v_amount),2),
    v_auth_user,coalesce(nullif(btrim(p_recorded_by_label),''),'Owner'),
    v_final_allocations,p_idempotency_key,'posted'
  );

  select to_jsonb(t) into v_existing_transaction
  from public.washdesk_customer_payment_transactions t
  where t.payment_id=p_payment_id;

  return jsonb_build_object(
    'ok',true,'duplicate',false,
    'payment_id',p_payment_id,
    'customer_id',p_customer_id,
    'amount',v_amount,
    'previous_outstanding',v_total_due,
    'remaining_outstanding',round(greatest(0,v_total_due-v_amount),2),
    'allocations',v_final_allocations,
    'transaction',v_existing_transaction,
    'payload',v_canonical
  );
end;
$function$;

revoke all on function public.washdesk_collect_customer_payment(uuid,text,numeric,text,date,text,text,text,text,jsonb) from public,anon;
grant execute on function public.washdesk_collect_customer_payment(uuid,text,numeric,text,date,text,text,text,text,jsonb) to authenticated;

create or replace function public.washdesk_reverse_customer_payment(
  p_payment_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path to ''
set statement_timeout to '30s'
set lock_timeout to '12s'
as $function$
declare
  v_auth_user uuid := auth.uid();
  v_owner_user uuid;
  v_transaction public.washdesk_customer_payment_transactions%rowtype;
  v_payload jsonb;
  v_canonical jsonb;
  v_payments jsonb := '[]'::jsonb;
  v_item jsonb;
  v_updated jsonb;
  v_active_count integer := 0;
  v_expected_count integer;
  v_now_ms bigint := (extract(epoch from clock_timestamp())*1000)::bigint;
begin
  if v_auth_user is null then raise exception 'Authentication required.'; end if;
  if length(btrim(coalesce(p_reason,''))) < 5 then
    raise exception 'A reversal reason of at least five characters is required.';
  end if;

  select w.owner_auth_user_id into v_owner_user
  from public.washdesk_workspace_members m
  join public.washdesk_workspaces w on w.id=m.workspace_id
  where m.auth_user_id=v_auth_user and m.role='owner'
  limit 1;

  if v_owner_user is null or v_owner_user <> v_auth_user then
    raise exception 'OWNER_ACCESS_REQUIRED: Only the signed-in Prime Auto Care Owner can reverse a customer payment.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_owner_user::text,0));

  select * into v_transaction
  from public.washdesk_customer_payment_transactions
  where payment_id=p_payment_id and owner_user_id=v_owner_user
  for update;

  if not found then raise exception 'Customer payment transaction was not found.'; end if;

  select payload into v_payload
  from public.washdesk_sync
  where user_id=v_owner_user
  for update;

  if v_transaction.status='reversed' then
    return jsonb_build_object(
      'ok',true,'duplicate',true,'payment_id',p_payment_id,
      'transaction',to_jsonb(v_transaction),'payload',v_payload
    );
  end if;

  select jsonb_array_length(v_transaction.allocation_details)
    into v_expected_count;

  for v_item in
    select item
    from jsonb_array_elements(coalesce(v_payload->'payments','[]'::jsonb)) with ordinality as rows(item,ordinality)
    order by ordinality
  loop
    if v_item->>'customerPaymentId'=p_payment_id::text
       and coalesce(v_item->>'status','posted') <> 'voided'
       and nullif(v_item->>'voidedAt','') is null then
      v_active_count := v_active_count+1;
      v_updated := jsonb_set(v_item,'{status}','"voided"'::jsonb,true);
      v_updated := jsonb_set(v_updated,'{voidedAt}',to_jsonb(v_now_ms),true);
      v_updated := jsonb_set(v_updated,'{voidReason}',to_jsonb(btrim(p_reason)),true);
      v_updated := jsonb_set(v_updated,'{updatedAt}',to_jsonb(v_now_ms),true);
      v_payments := v_payments || jsonb_build_array(v_updated);
    else
      v_payments := v_payments || jsonb_build_array(v_item);
    end if;
  end loop;

  if v_active_count <> v_expected_count then
    raise exception 'Payment allocations no longer match the transaction audit. No reversal was applied; review the invoice payment history.';
  end if;

  v_payload := jsonb_set(v_payload,'{payments}',v_payments,true);
  v_payload := jsonb_set(
    v_payload,'{paymentEvents}',
    coalesce(v_payload->'paymentEvents','[]'::jsonb) || jsonb_build_array(jsonb_build_object(
      'id',gen_random_uuid()::text,
      'type','customer-payment-reversed',
      'paymentId',p_payment_id::text,
      'reason',btrim(p_reason),
      'actor',v_auth_user::text,
      'createdAt',v_now_ms
    )),true
  );

  v_canonical := public.washdesk_merge_sync_owner_internal(v_payload);

  update public.washdesk_customer_payment_transactions
  set status='reversed',reversal_reason=btrim(p_reason),
      reversed_at=now(),reversed_by=v_auth_user
  where payment_id=p_payment_id and owner_user_id=v_owner_user;

  select to_jsonb(t) into v_updated
  from public.washdesk_customer_payment_transactions t
  where t.payment_id=p_payment_id;

  return jsonb_build_object(
    'ok',true,'duplicate',false,'payment_id',p_payment_id,
    'transaction',v_updated,'payload',v_canonical
  );
end;
$function$;

revoke all on function public.washdesk_reverse_customer_payment(uuid,text) from public,anon;
grant execute on function public.washdesk_reverse_customer_payment(uuid,text) to authenticated;

commit;
