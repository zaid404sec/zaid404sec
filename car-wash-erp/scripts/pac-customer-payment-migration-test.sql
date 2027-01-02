\set ON_ERROR_STOP on
create extension if not exists pgcrypto;

do $roles$
begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
end;
$roles$;

create schema if not exists auth;
create table auth.users(id uuid primary key);
create or replace function auth.uid()
returns uuid language sql stable
as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema auth to anon,authenticated;
grant execute on function auth.uid() to anon,authenticated;

create table public.washdesk_workspaces(
  id uuid primary key,
  owner_auth_user_id uuid not null references auth.users(id)
);
create table public.washdesk_workspace_members(
  workspace_id uuid not null references public.washdesk_workspaces(id),
  auth_user_id uuid not null references auth.users(id),
  role text not null,
  primary key(workspace_id,auth_user_id)
);
create table public.washdesk_sync(
  user_id uuid primary key references auth.users(id),
  payload jsonb not null
);

create or replace function public.washdesk_safe_number(p_value text)
returns numeric language plpgsql immutable
as $$
begin
  if p_value is null or btrim(p_value)='' then return 0; end if;
  return p_value::numeric;
exception when others then return 0;
end;
$$;

create or replace function public.washdesk_merge_sync_owner_internal(p_payload jsonb)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_owner uuid; v_result jsonb;
begin
  select w.owner_auth_user_id into v_owner
  from public.washdesk_workspace_members m
  join public.washdesk_workspaces w on w.id=m.workspace_id
  where m.auth_user_id=auth.uid();
  if v_owner is null then raise exception 'Workspace membership is missing.'; end if;
  update public.washdesk_sync set payload=p_payload where user_id=v_owner returning payload into v_result;
  if not found then raise exception 'Canonical Owner sync row is missing.'; end if;
  return v_result;
end;
$$;

insert into auth.users(id) values
 ('11111111-1111-4111-8111-111111111111'),
 ('22222222-2222-4222-8222-222222222222'),
 ('33333333-3333-4333-8333-333333333333');
insert into public.washdesk_workspaces(id,owner_auth_user_id)
values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','11111111-1111-4111-8111-111111111111');
insert into public.washdesk_workspace_members(workspace_id,auth_user_id,role) values
 -- The original anonymous install remains the canonical sync-row key,
 -- while the verified authenticated Owner is a distinct workspace member.
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','33333333-3333-4333-8333-333333333333','owner'),
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','22222222-2222-4222-8222-222222222222','staff');

-- The application Owner reads the canonical sync payload through its normal authenticated grant.
grant select on public.washdesk_sync, public.washdesk_workspaces, public.washdesk_workspace_members to authenticated;

insert into public.washdesk_sync(user_id,payload) values(
 '11111111-1111-4111-8111-111111111111',
 jsonb_build_object(
  'customers',jsonb_build_array(jsonb_build_object('id','customer-1','name','Regression Customer','createdAt',100,'updatedAt',100)),
  'invoices',jsonb_build_array(
    jsonb_build_object('id','invoice-1','number','INV-001','date','2026-01-01','createdAt',100,'grandTotal',100,'customerId','customer-1','cancelled',false,'complimentary',false),
    jsonb_build_object('id','invoice-2','number','INV-002','date','2026-01-02','createdAt',200,'grandTotal',200,'customerId','customer-1','cancelled',false,'complimentary',false),
    jsonb_build_object('id','invoice-3','number','INV-003','date','2026-01-03','createdAt',300,'grandTotal',100,'customerId','customer-1','cancelled',false,'complimentary',false),
    jsonb_build_object('id','invoice-4','number','INV-004','date','2026-01-04','createdAt',400,'grandTotal',200,'customerId','customer-1','cancelled',false,'complimentary',false)
  ),
  'payments','[]'::jsonb,
  'paymentEvents','[]'::jsonb
 )
);

set app.pac_verified_backup_sha256 = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
set app.pac_staging_validation_sha256 = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
set app.pac_backup_restore_verified = 'YES';
set app.pac_owner_approval_reference = 'ISOLATED-CI-APPROVAL';

\ir ../supabase/migrations/20261227000200_customer_level_outstanding_collections.sql

set role authenticated;
set request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';

select public.washdesk_collect_customer_payment(
 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1','customer-1',150,'Cash',current_date,null,'FIFO test','Owner','customer-payment-idem-0001',null
);
reset role;
do $fifo_check$
declare v_payload jsonb; v_alloc jsonb; v_total numeric;
begin
 select payload into v_payload from public.washdesk_sync where user_id='11111111-1111-4111-8111-111111111111';
 select allocation_details into v_alloc from public.washdesk_customer_payment_transactions where payment_id='cccccccc-cccc-4ccc-8ccc-ccccccccccc1';
 if jsonb_array_length(v_alloc)<>2 then raise exception 'FIFO did not allocate across two invoices.'; end if;
 if (v_alloc->0->>'amount')::numeric<>100 or (v_alloc->1->>'amount')::numeric<>50 then raise exception 'FIFO oldest-first allocation amounts are incorrect.'; end if;
 select sum((item->>'amount')::numeric) into v_total from jsonb_array_elements(v_payload->'payments') as rows(item)
 where item->>'customerPaymentId'='cccccccc-cccc-4ccc-8ccc-ccccccccccc1' and item->>'status'='posted';
 if v_total<>150 then raise exception 'Invoice child payment rows do not equal the collection header.'; end if;
end;
$fifo_check$;

set role authenticated;
set request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
select public.washdesk_collect_customer_payment(
 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1','customer-1',150,'Cash',current_date,null,'Retry test','Owner','customer-payment-idem-0001',null
);
reset role;
do $idempotency_check$
declare v_count integer; v_payload jsonb;
begin
 select count(*) into v_count from public.washdesk_customer_payment_transactions;
 select payload into v_payload from public.washdesk_sync where user_id='11111111-1111-4111-8111-111111111111';
 if v_count<>1 then raise exception 'Idempotent retry created a duplicate transaction header.'; end if;
 if (select count(*) from jsonb_array_elements(v_payload->'payments') as rows(item))<>2 then raise exception 'Idempotent retry duplicated child payment rows.'; end if;
end;
$idempotency_check$;

set role authenticated;
set request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
select public.washdesk_collect_customer_payment(
 'cccccccc-cccc-4ccc-8ccc-ccccccccccc2','customer-1',75,'Online / UPI',current_date,'UPI-TEST-2','Partial test','Owner','customer-payment-idem-0002',null
);
select public.washdesk_collect_customer_payment(
 'cccccccc-cccc-4ccc-8ccc-ccccccccccc3','customer-1',40,'Bank Transfer',current_date,'BANK-TEST-3','Manual allocation test','Owner','customer-payment-idem-0003',
 jsonb_build_array(jsonb_build_object('invoice_id','invoice-3','amount',40))
);

do $overpayment_check$
begin
  perform public.washdesk_collect_customer_payment(
   'cccccccc-cccc-4ccc-8ccc-ccccccccccc4','customer-1',9999,'Cash',current_date,null,'Overpayment test','Owner','customer-payment-idem-0004',null
  );
  raise exception 'TEST_FAILED: overpayment was accepted.';
exception when others then
  if sqlerrm='TEST_FAILED: overpayment was accepted.' then raise; end if;
  if sqlerrm<>'Payment exceeds the customer outstanding balance.' then raise; end if;
end;
$overpayment_check$;

select public.washdesk_reverse_customer_payment('cccccccc-cccc-4ccc-8ccc-ccccccccccc1','Regression reversal reason');
select public.washdesk_reverse_customer_payment('cccccccc-cccc-4ccc-8ccc-ccccccccccc1','Regression reversal reason');
reset role;
do $reversal_check$
declare v_payload jsonb; v_voided integer; v_status text; v_due numeric;
begin
 select payload into v_payload from public.washdesk_sync where user_id='11111111-1111-4111-8111-111111111111';
 select count(*) into v_voided from jsonb_array_elements(v_payload->'payments') as rows(item)
 where item->>'customerPaymentId'='cccccccc-cccc-4ccc-8ccc-ccccccccccc1' and item->>'status'='voided';
 if v_voided<>2 then raise exception 'Reversal did not void every child invoice payment row.'; end if;
 select status into v_status from public.washdesk_customer_payment_transactions where payment_id='cccccccc-cccc-4ccc-8ccc-ccccccccccc1';
 if v_status<>'reversed' then raise exception 'Collection header was not marked reversed.'; end if;
 select sum(public.washdesk_safe_number(inv.item->>'grandTotal')-coalesce((
   select sum(public.washdesk_safe_number(pay.item->>'amount')) from jsonb_array_elements(v_payload->'payments') as pay(item)
   where pay.item->>'invoiceId'=inv.item->>'id' and coalesce(pay.item->>'status','posted')<>'voided'
 ),0)) into v_due
 from jsonb_array_elements(v_payload->'invoices') as inv(item)
 where inv.item->>'customerId'='customer-1' and inv.item->>'id'<>'invoice-4';
 if v_due<>285 then raise exception 'Reversal did not restore the correct outstanding balance; got %',v_due; end if;
end;
$reversal_check$;

-- Exact Owner acceptance scenario: one ₹200 invoice is settled by ₹50 + ₹50 + ₹100.
set role authenticated;
set request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
select public.washdesk_collect_customer_payment(
 'cccccccc-cccc-4ccc-8ccc-ccccccccccc6','customer-1',50,'Cash',current_date,null,'₹200 invoice first partial','Owner','customer-payment-idem-0200-01',
 jsonb_build_array(jsonb_build_object('invoice_id','invoice-4','amount',50))
);
select public.washdesk_collect_customer_payment(
 'cccccccc-cccc-4ccc-8ccc-ccccccccccc7','customer-1',50,'Online / UPI',current_date,'UPI-200-02','₹200 invoice second partial','Owner','customer-payment-idem-0200-02',
 jsonb_build_array(jsonb_build_object('invoice_id','invoice-4','amount',50))
);
select public.washdesk_collect_customer_payment(
 'cccccccc-cccc-4ccc-8ccc-ccccccccccc8','customer-1',100,'Bank Transfer',current_date,'BANK-200-03','₹200 invoice final settlement','Owner','customer-payment-idem-0200-03',
 jsonb_build_array(jsonb_build_object('invoice_id','invoice-4','amount',100))
);
reset role;
do $two_hundred_invoice_check$
declare v_payload jsonb; v_due numeric; v_paid numeric; v_count integer;
begin
 select payload into v_payload from public.washdesk_sync where user_id='11111111-1111-4111-8111-111111111111';
 select coalesce(sum(public.washdesk_safe_number(item->>'amount')),0) into v_paid
 from jsonb_array_elements(v_payload->'payments') as rows(item)
 where item->>'invoiceId'='invoice-4' and coalesce(item->>'status','posted')<>'voided';
 v_due:=200-v_paid;
 if v_paid<>200 or v_due<>0 then raise exception '₹200 invoice was not fully settled: paid %, due %',v_paid,v_due; end if;
 if (select remaining_outstanding from public.washdesk_customer_payment_transactions where payment_id='cccccccc-cccc-4ccc-8ccc-ccccccccccc6')<>435 then raise exception 'First ₹50 collection did not preserve the correct customer balance.'; end if;
 if (select remaining_outstanding from public.washdesk_customer_payment_transactions where payment_id='cccccccc-cccc-4ccc-8ccc-ccccccccccc7')<>385 then raise exception 'Second ₹50 collection did not preserve the correct customer balance.'; end if;
 if (select remaining_outstanding from public.washdesk_customer_payment_transactions where payment_id='cccccccc-cccc-4ccc-8ccc-ccccccccccc8')<>285 then raise exception 'Final ₹100 collection did not preserve the correct customer balance.'; end if;
 select count(*) into v_count from jsonb_array_elements(v_payload->'payments') as rows(item) where item->>'invoiceId'='invoice-4' and coalesce(item->>'status','posted')='posted';
 if v_count<>3 then raise exception 'The ₹200 invoice payment history must contain three committed receipts.'; end if;
end;
$two_hundred_invoice_check$;

-- Reversal of a partial receipt must restore exactly that invoice's remaining due,
-- require a meaningful reason, and preserve the original receipt in the audit ledger.
set role authenticated;
set request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
do $required_reversal_reason$
begin
  perform public.washdesk_reverse_customer_payment('cccccccc-cccc-4ccc-8ccc-ccccccccccc7','');
  raise exception 'TEST_FAILED: a reversal without a reason was accepted.';
exception when others then
  if sqlerrm='TEST_FAILED: a reversal without a reason was accepted.' then raise; end if;
  if sqlerrm<>'A reversal reason of at least five characters is required.' then raise; end if;
end;
$required_reversal_reason$;
select public.washdesk_reverse_customer_payment(
 'cccccccc-cccc-4ccc-8ccc-ccccccccccc6',
 'Customer bank transfer correction'
);
reset role;
do $partial_reversal_balance_check$
declare v_payload jsonb; v_invoice_due numeric; v_customer_due numeric; v_status text;
begin
  select payload into v_payload from public.washdesk_sync
  where user_id='11111111-1111-4111-8111-111111111111';
  select coalesce(sum(public.washdesk_safe_number(item->>'amount')),0) into v_customer_due
  from jsonb_array_elements(v_payload->'invoices') as inv(item)
  cross join lateral (select inv.item as invoice) source
  where inv.item->>'customerId'='customer-1';
  -- Recompute invoice-level due from all non-voided canonical payment rows.
  select public.washdesk_safe_number(invoice.item->>'grandTotal')-coalesce((
    select sum(public.washdesk_safe_number(pay.item->>'amount'))
    from jsonb_array_elements(v_payload->'payments') as pay(item)
    where pay.item->>'invoiceId'='invoice-4'
      and coalesce(pay.item->>'status','posted')<>'voided'
      and nullif(pay.item->>'voidedAt','') is null
  ),0) into v_invoice_due
  from jsonb_array_elements(v_payload->'invoices') as invoice(item)
  where invoice.item->>'id'='invoice-4';
  select status into v_status
  from public.washdesk_customer_payment_transactions
  where payment_id='cccccccc-cccc-4ccc-8ccc-ccccccccccc6';
  if v_status<>'reversed' then raise exception 'Partial receipt reversal was not recorded in payment history.'; end if;
  if v_invoice_due<>50 then raise exception 'Reversing the first ₹50 receipt must restore ₹50 on invoice-4; got %',v_invoice_due; end if;
  select coalesce(sum(public.washdesk_safe_number(invoice.item->>'grandTotal')-coalesce((
    select sum(public.washdesk_safe_number(pay.item->>'amount'))
    from jsonb_array_elements(v_payload->'payments') as pay(item)
    where pay.item->>'invoiceId'=invoice.item->>'id'
      and coalesce(pay.item->>'status','posted')<>'voided'
      and nullif(pay.item->>'voidedAt','') is null
  ),0)),0) into v_customer_due
  from jsonb_array_elements(v_payload->'invoices') as invoice(item)
  where invoice.item->>'customerId'='customer-1'
    and coalesce((invoice.item->>'cancelled')::boolean,false)=false
    and coalesce((invoice.item->>'complimentary')::boolean,false)=false;
  if v_customer_due<>335 then raise exception 'Customer outstanding must recover by exactly ₹50 after partial reversal; got %',v_customer_due; end if;
end;
$partial_reversal_balance_check$;

-- The restored ₹50 must be collectable again against the same invoice.
set role authenticated;
set request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
select public.washdesk_collect_customer_payment(
 'cccccccc-cccc-4ccc-8ccc-ccccccccccc9','customer-1',50,'Cash',current_date,null,'Recollect restored invoice balance','Owner','customer-payment-idem-0200-04',
 jsonb_build_array(jsonb_build_object('invoice_id','invoice-4','amount',50))
);
reset role;
do $recollected_invoice_balance_check$
declare v_payload jsonb; v_invoice_due numeric; v_customer_due numeric; v_posted integer; v_voided integer;
begin
  select payload into v_payload from public.washdesk_sync
  where user_id='11111111-1111-4111-8111-111111111111';
  select public.washdesk_safe_number(invoice.item->>'grandTotal')-coalesce((
    select sum(public.washdesk_safe_number(pay.item->>'amount'))
    from jsonb_array_elements(v_payload->'payments') as pay(item)
    where pay.item->>'invoiceId'='invoice-4'
      and coalesce(pay.item->>'status','posted')<>'voided'
      and nullif(pay.item->>'voidedAt','') is null
  ),0) into v_invoice_due
  from jsonb_array_elements(v_payload->'invoices') as invoice(item)
  where invoice.item->>'id'='invoice-4';
  select coalesce(sum(public.washdesk_safe_number(invoice.item->>'grandTotal')-coalesce((
    select sum(public.washdesk_safe_number(pay.item->>'amount'))
    from jsonb_array_elements(v_payload->'payments') as pay(item)
    where pay.item->>'invoiceId'=invoice.item->>'id'
      and coalesce(pay.item->>'status','posted')<>'voided'
      and nullif(pay.item->>'voidedAt','') is null
  ),0)),0) into v_customer_due
  from jsonb_array_elements(v_payload->'invoices') as invoice(item)
  where invoice.item->>'customerId'='customer-1'
    and coalesce((invoice.item->>'cancelled')::boolean,false)=false
    and coalesce((invoice.item->>'complimentary')::boolean,false)=false;
  select count(*) into v_posted from jsonb_array_elements(v_payload->'payments') as pay(item)
  where pay.item->>'invoiceId'='invoice-4' and coalesce(pay.item->>'status','posted')='posted'
    and nullif(pay.item->>'voidedAt','') is null;
  select count(*) into v_voided from jsonb_array_elements(v_payload->'payments') as pay(item)
  where pay.item->>'invoiceId'='invoice-4' and coalesce(pay.item->>'status','')='voided';
  if v_invoice_due<>0 or v_customer_due<>285 then raise exception 'Recollection did not settle the invoice/customer balance: invoice due %, customer due %',v_invoice_due,v_customer_due; end if;
  if v_posted<>3 or v_voided<>1 then raise exception 'Payment history did not preserve one reversed receipt and three active receipts.'; end if;
end;
$recollected_invoice_balance_check$;

set role authenticated;
set request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
do $owner_visibility$
declare v_count integer; v_mapping_count integer; v_identity_count integer;
begin
 select count(*) into v_mapping_count
 from public.washdesk_workspace_members m
 join public.washdesk_workspaces w on w.id=m.workspace_id
 where m.auth_user_id=auth.uid() and m.role='owner'
   and m.auth_user_id<>w.owner_auth_user_id;
 if v_mapping_count<>1 then raise exception 'Test fixture must represent the supported legacy canonical-owner mismatch.'; end if;
 select count(*) into v_count from public.washdesk_customer_payment_transactions;
 if v_count<>7 then raise exception 'Authenticated Owner could not read all seven payment transaction headers.'; end if;
 select count(*) into v_identity_count from public.washdesk_customer_payment_transactions
 where owner_user_id='11111111-1111-4111-8111-111111111111'
   and recorded_by='33333333-3333-4333-8333-333333333333';
 if v_identity_count<>7 then raise exception 'Transaction rows must retain the canonical sync owner and separately record the authenticated Owner actor.'; end if;
end;
$owner_visibility$;
reset role;

set role authenticated;
set request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
do $staff_denied$
declare v_count integer;
begin
 select count(*) into v_count from public.washdesk_customer_payment_transactions;
 if v_count<>0 then raise exception 'Staff unexpectedly read customer payment transactions.'; end if;
 begin
   perform public.washdesk_collect_customer_payment(
    'cccccccc-cccc-4ccc-8ccc-ccccccccccc5','customer-1',10,'Cash',current_date,null,'Staff test','Staff','customer-payment-idem-0005',null
   );
   raise exception 'TEST_FAILED: staff payment collection was accepted.';
 exception when others then
   if sqlerrm='TEST_FAILED: staff payment collection was accepted.' then raise; end if;
   if sqlerrm not like 'OWNER_ACCESS_REQUIRED:%' then raise; end if;
 end;
end;
$staff_denied$;
reset role;

\ir pac-invoice-later-payment-acceptance.sql
\ir pac-customer-outstanding-2650-acceptance.sql

select 'PASS: customer collection migration, legacy canonical Owner identity, exact RPC signatures, FIFO, partial/manual allocations, idempotency, overpayment rejection, reversal, child rows, and Owner-only RLS.' as result;
