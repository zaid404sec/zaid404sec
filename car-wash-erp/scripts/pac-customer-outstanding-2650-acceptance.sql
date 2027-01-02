-- UNIT-019: exact combined customer outstanding collection across three invoices.
-- Included by pac-customer-payment-migration-test.sql and run only on disposable CI Postgres.
update public.washdesk_sync
set payload=jsonb_set(
  jsonb_set(payload,'{customers}',coalesce(payload->'customers','[]'::jsonb) || jsonb_build_array(
    jsonb_build_object('id','unit019-fifo-customer','name','UNIT019 FIFO Customer','createdAt',19001,'updatedAt',19001),
    jsonb_build_object('id','unit019-manual-customer','name','UNIT019 Manual Customer','createdAt',19101,'updatedAt',19101)
  ),true),
  '{invoices}',coalesce(payload->'invoices','[]'::jsonb) || jsonb_build_array(
    jsonb_build_object('id','unit019-fifo-1','number','U019-FIFO-001','date','2026-01-01','createdAt',19001,'grandTotal',1000,'customerId','unit019-fifo-customer','cancelled',false,'complimentary',false),
    jsonb_build_object('id','unit019-fifo-2','number','U019-FIFO-002','date','2026-01-02','createdAt',19002,'grandTotal',1000,'customerId','unit019-fifo-customer','cancelled',false,'complimentary',false),
    jsonb_build_object('id','unit019-fifo-3','number','U019-FIFO-003','date','2026-01-03','createdAt',19003,'grandTotal',650,'customerId','unit019-fifo-customer','cancelled',false,'complimentary',false),
    jsonb_build_object('id','unit019-manual-1','number','U019-MAN-001','date','2026-01-01','createdAt',19101,'grandTotal',1000,'customerId','unit019-manual-customer','cancelled',false,'complimentary',false),
    jsonb_build_object('id','unit019-manual-2','number','U019-MAN-002','date','2026-01-02','createdAt',19102,'grandTotal',1000,'customerId','unit019-manual-customer','cancelled',false,'complimentary',false),
    jsonb_build_object('id','unit019-manual-3','number','U019-MAN-003','date','2026-01-03','createdAt',19103,'grandTotal',650,'customerId','unit019-manual-customer','cancelled',false,'complimentary',false)
  ),true
)
where user_id='11111111-1111-4111-8111-111111111111';

do $unit019_opening_balance$
declare v_payload jsonb; v_due numeric;
begin
 select payload into v_payload from public.washdesk_sync where user_id='11111111-1111-4111-8111-111111111111';
 select coalesce(sum(
   public.washdesk_safe_number(inv.item->>'grandTotal') - coalesce((
     select sum(public.washdesk_safe_number(pay.item->>'amount'))
     from jsonb_array_elements(v_payload->'payments') pay(item)
     where pay.item->>'invoiceId'=inv.item->>'id'
       and coalesce(pay.item->>'status','posted')<>'voided'
       and nullif(pay.item->>'voidedAt','') is null
   ),0)
 ),0) into v_due
 from jsonb_array_elements(v_payload->'invoices') inv(item)
 where inv.item->>'customerId' in ('unit019-fifo-customer','unit019-manual-customer');
 if v_due<>5300 then raise exception 'Both UNIT-019 customers must open with ₹2,650 each; total expected ₹5,300 but got ₹%',v_due; end if;
end;
$unit019_opening_balance$;

-- FIFO: collect one ₹2,000 cash receipt against ₹2,650 across three saved invoices.
set role authenticated;
set request.jwt.claim.sub='33333333-3333-4333-8333-333333333333';
select public.washdesk_collect_customer_payment(
 'd1901900-0000-4000-8000-000000000001','unit019-fifo-customer',2000,'Cash',current_date,
 'UNIT019-FIFO-CASH-2000','₹2,650 outstanding; one ₹2,000 FIFO collection','Owner',
 'unit019-fifo-cash-2000-idempotency-key-0001',null
);
select public.washdesk_collect_customer_payment(
 'd1901900-0000-4000-8000-000000000001','unit019-fifo-customer',2000,'Cash',current_date,
 'UNIT019-FIFO-CASH-2000','retry same FIFO receipt','Owner',
 'unit019-fifo-cash-2000-idempotency-key-0001',null
);
reset role;

do $unit019_fifo_reconcile$
declare v_payload jsonb; v_alloc jsonb; v_header_count integer; v_child_count integer;
        v_event_count integer; v_paid numeric; v_due numeric; v_cash numeric;
begin
 select payload into v_payload from public.washdesk_sync where user_id='11111111-1111-4111-8111-111111111111';
 select allocation_details into v_alloc from public.washdesk_customer_payment_transactions
 where payment_id='d1901900-0000-4000-8000-000000000001';
 if jsonb_array_length(v_alloc)<>2 then raise exception 'FIFO must create two invoice allocations for ₹2,000 across the two oldest ₹1,000 bills.'; end if;
 if v_alloc->0->>'invoice_id'<>'unit019-fifo-1' or public.washdesk_safe_number(v_alloc->0->>'amount')<>1000 then
   raise exception 'FIFO allocation 1 must be ₹1,000 to the oldest invoice.';
 end if;
 if v_alloc->1->>'invoice_id'<>'unit019-fifo-2' or public.washdesk_safe_number(v_alloc->1->>'amount')<>1000 then
   raise exception 'FIFO allocation 2 must be ₹1,000 to the second-oldest invoice.';
 end if;
 select count(*) into v_header_count from public.washdesk_customer_payment_transactions
 where payment_id='d1901900-0000-4000-8000-000000000001'
   and customer_id='unit019-fifo-customer' and amount=2000 and previous_outstanding=2650 and remaining_outstanding=650 and status='posted';
 if v_header_count<>1 then raise exception 'FIFO receipt must be represented by exactly one ₹2,000 collection header with ₹650 remaining.'; end if;
 select count(*) into v_child_count from jsonb_array_elements(v_payload->'payments') p(item)
 where p.item->>'customerPaymentId'='d1901900-0000-4000-8000-000000000001' and coalesce(p.item->>'status','posted')='posted';
 if v_child_count<>2 then raise exception 'FIFO retry must not duplicate its two invoice child allocation rows.'; end if;
 select count(*) into v_event_count from jsonb_array_elements(v_payload->'paymentEvents') e(item)
 where e.item->>'paymentId'='d1901900-0000-4000-8000-000000000001' and e.item->>'type'='customer-payment-collected';
 if v_event_count<>1 then raise exception 'FIFO retry must not duplicate its collection event.'; end if;
 select coalesce(sum(public.washdesk_safe_number(p.item->>'amount')),0) into v_paid
 from jsonb_array_elements(v_payload->'payments') p(item)
 join jsonb_array_elements(v_payload->'invoices') i(item) on i.item->>'id'=p.item->>'invoiceId'
 where i.item->>'customerId'='unit019-fifo-customer' and coalesce(p.item->>'status','posted')<>'voided' and nullif(p.item->>'voidedAt','') is null;
 if v_paid<>2000 then raise exception 'FIFO customer child allocations must total exactly ₹2,000, got ₹%',v_paid; end if;
 select coalesce(sum(public.washdesk_safe_number(i.item->>'grandTotal')-coalesce((
   select sum(public.washdesk_safe_number(p.item->>'amount'))
   from jsonb_array_elements(v_payload->'payments') p(item)
   where p.item->>'invoiceId'=i.item->>'id' and coalesce(p.item->>'status','posted')<>'voided' and nullif(p.item->>'voidedAt','') is null
 ),0)),0) into v_due
 from jsonb_array_elements(v_payload->'invoices') i(item)
 where i.item->>'customerId'='unit019-fifo-customer';
 if v_due<>650 then raise exception 'FIFO customer remaining outstanding must equal ₹650, got ₹%',v_due; end if;
 if exists(
   select 1 from jsonb_array_elements(v_payload->'payments') p(item)
   where p.item->>'invoiceId'='unit019-fifo-3' and p.item->>'customerPaymentId'='d1901900-0000-4000-8000-000000000001'
 ) then raise exception 'FIFO must leave the third ₹650 invoice untouched.'; end if;
 select coalesce(sum(public.washdesk_safe_number(p.item->>'amount')),0) into v_cash
 from jsonb_array_elements(v_payload->'payments') p(item)
 where p.item->>'customerPaymentId'='d1901900-0000-4000-8000-000000000001'
   and p.item->>'date'=current_date::text and p.item->>'mode'='Cash' and coalesce(p.item->>'status','posted')='posted';
 if v_cash<>2000 then raise exception 'Dated cash report must attribute exactly ₹2,000 to this one FIFO receipt; got ₹%',v_cash; end if;
end;
$unit019_fifo_reconcile$;

-- Manual allocation: one ₹2,000 bank receipt distributed as ₹1,000 / ₹650 / ₹350.
set role authenticated;
set request.jwt.claim.sub='33333333-3333-4333-8333-333333333333';
select public.washdesk_collect_customer_payment(
 'd1901900-0000-4000-8000-000000000002','unit019-manual-customer',2000,'Bank Transfer',current_date,
 'UNIT019-MANUAL-BANK-2000','Owner-directed three-invoice allocation','Owner',
 'unit019-manual-bank-2000-idempotency-key-0002',
 jsonb_build_array(
   jsonb_build_object('invoice_id','unit019-manual-1','amount',1000),
   jsonb_build_object('invoice_id','unit019-manual-2','amount',650),
   jsonb_build_object('invoice_id','unit019-manual-3','amount',350)
 )
);
reset role;

do $unit019_manual_reconcile$
declare v_payload jsonb; v_alloc jsonb; v_header_count integer; v_child_count integer;
        v_due numeric; v_paid numeric; v_cash numeric; v_bank numeric; v_due_1 numeric; v_due_2 numeric; v_due_3 numeric;
begin
 select payload into v_payload from public.washdesk_sync where user_id='11111111-1111-4111-8111-111111111111';
 select allocation_details into v_alloc from public.washdesk_customer_payment_transactions
 where payment_id='d1901900-0000-4000-8000-000000000002';
 if jsonb_array_length(v_alloc)<>3 then raise exception 'Manual allocation must create three explicit invoice allocation rows.'; end if;
 if public.washdesk_safe_number(v_alloc->0->>'amount')<>1000
    or public.washdesk_safe_number(v_alloc->1->>'amount')<>650
    or public.washdesk_safe_number(v_alloc->2->>'amount')<>350 then
   raise exception 'Manual allocation must retain the Owner-entered ₹1,000 / ₹650 / ₹350 amounts in order.';
 end if;
 select count(*) into v_header_count from public.washdesk_customer_payment_transactions
 where payment_id='d1901900-0000-4000-8000-000000000002'
   and customer_id='unit019-manual-customer' and amount=2000 and previous_outstanding=2650 and remaining_outstanding=650 and payment_method='Bank Transfer' and status='posted';
 if v_header_count<>1 then raise exception 'Manual collection must be one ₹2,000 bank transfer header with ₹650 outstanding.'; end if;
 select count(*) into v_child_count from jsonb_array_elements(v_payload->'payments') p(item)
 where p.item->>'customerPaymentId'='d1901900-0000-4000-8000-000000000002' and coalesce(p.item->>'status','posted')='posted';
 if v_child_count<>3 then raise exception 'Manual collection must have exactly three committed invoice child rows.'; end if;
 select coalesce(sum(public.washdesk_safe_number(p.item->>'amount')),0) into v_paid
 from jsonb_array_elements(v_payload->'payments') p(item)
 join jsonb_array_elements(v_payload->'invoices') i(item) on i.item->>'id'=p.item->>'invoiceId'
 where i.item->>'customerId'='unit019-manual-customer' and coalesce(p.item->>'status','posted')<>'voided' and nullif(p.item->>'voidedAt','') is null;
 if v_paid<>2000 then raise exception 'Manual child allocations must sum to ₹2,000, got ₹%',v_paid; end if;
 select public.washdesk_safe_number(i.item->>'grandTotal')-coalesce((
   select sum(public.washdesk_safe_number(p.item->>'amount')) from jsonb_array_elements(v_payload->'payments') p(item)
   where p.item->>'invoiceId'=i.item->>'id' and coalesce(p.item->>'status','posted')<>'voided' and nullif(p.item->>'voidedAt','') is null
 ),0) into v_due_1 from jsonb_array_elements(v_payload->'invoices') i(item) where i.item->>'id'='unit019-manual-1';
 select public.washdesk_safe_number(i.item->>'grandTotal')-coalesce((
   select sum(public.washdesk_safe_number(p.item->>'amount')) from jsonb_array_elements(v_payload->'payments') p(item)
   where p.item->>'invoiceId'=i.item->>'id' and coalesce(p.item->>'status','posted')<>'voided' and nullif(p.item->>'voidedAt','') is null
 ),0) into v_due_2 from jsonb_array_elements(v_payload->'invoices') i(item) where i.item->>'id'='unit019-manual-2';
 select public.washdesk_safe_number(i.item->>'grandTotal')-coalesce((
   select sum(public.washdesk_safe_number(p.item->>'amount')) from jsonb_array_elements(v_payload->'payments') p(item)
   where p.item->>'invoiceId'=i.item->>'id' and coalesce(p.item->>'status','posted')<>'voided' and nullif(p.item->>'voidedAt','') is null
 ),0) into v_due_3 from jsonb_array_elements(v_payload->'invoices') i(item) where i.item->>'id'='unit019-manual-3';
 if v_due_1<>0 or v_due_2<>350 or v_due_3<>300 then
   raise exception 'Manual invoice dues must be ₹0 / ₹350 / ₹300; got ₹% / ₹% / ₹%',v_due_1,v_due_2,v_due_3;
 end if;
 select coalesce(sum(public.washdesk_safe_number(p.item->>'amount')),0) into v_bank
 from jsonb_array_elements(v_payload->'payments') p(item)
 where p.item->>'customerPaymentId'='d1901900-0000-4000-8000-000000000002'
   and p.item->>'date'=current_date::text and p.item->>'mode'='Bank Transfer' and coalesce(p.item->>'status','posted')='posted';
 select coalesce(sum(public.washdesk_safe_number(p.item->>'amount')),0) into v_cash
 from jsonb_array_elements(v_payload->'payments') p(item)
 where p.item->>'customerPaymentId'='d1901900-0000-4000-8000-000000000002'
   and p.item->>'date'=current_date::text and p.item->>'mode'='Cash' and coalesce(p.item->>'status','posted')='posted';
 if v_bank<>2000 or v_cash<>0 then raise exception 'Manual daily reports must show Bank Transfer ₹2,000 and Cash ₹0; got ₹% / ₹%',v_bank,v_cash; end if;
 select coalesce(sum(public.washdesk_safe_number(i.item->>'grandTotal')-coalesce((
   select sum(public.washdesk_safe_number(p.item->>'amount')) from jsonb_array_elements(v_payload->'payments') p(item)
   where p.item->>'invoiceId'=i.item->>'id' and coalesce(p.item->>'status','posted')<>'voided' and nullif(p.item->>'voidedAt','') is null
 ),0)),0) into v_due
 from jsonb_array_elements(v_payload->'invoices') i(item) where i.item->>'customerId'='unit019-manual-customer';
 if v_due<>650 then raise exception 'Manual customer combined outstanding must equal ₹650, got ₹%',v_due; end if;
end;
$unit019_manual_reconcile$;

-- Invalid manual allocations must be rejected atomically without a header/child row.
set role authenticated;
set request.jwt.claim.sub='33333333-3333-4333-8333-333333333333';
do $unit019_invalid_manual$
begin
  begin
    perform public.washdesk_collect_customer_payment(
      'd1901900-0000-4000-8000-000000000003','unit019-manual-customer',100,'Cash',current_date,null,'duplicate invoice allocation','Owner',
      'unit019-invalid-duplicate-invoice-0003',
      jsonb_build_array(jsonb_build_object('invoice_id','unit019-manual-2','amount',50),jsonb_build_object('invoice_id','unit019-manual-2','amount',50))
    );
    raise exception 'TEST_FAILED duplicate invoice selection was accepted.';
  exception when others then
    if sqlerrm='TEST_FAILED duplicate invoice selection was accepted.' then raise; end if;
    if sqlerrm<>'An invoice can appear only once in manual allocations.' then raise; end if;
  end;
  begin
    perform public.washdesk_collect_customer_payment(
      'd1901900-0000-4000-8000-000000000004','unit019-manual-customer',100,'Cash',current_date,null,'foreign invoice allocation','Owner',
      'unit019-invalid-foreign-invoice-0004',
      jsonb_build_array(jsonb_build_object('invoice_id','unit019-fifo-3','amount',100))
    );
    raise exception 'TEST_FAILED foreign invoice was accepted.';
  exception when others then
    if sqlerrm='TEST_FAILED foreign invoice was accepted.' then raise; end if;
    if sqlerrm<>'A manual allocation references an invoice that is not outstanding for this customer.' then raise; end if;
  end;
  begin
    perform public.washdesk_collect_customer_payment(
      'd1901900-0000-4000-8000-000000000005','unit019-manual-customer',100,'Cash',current_date,null,'mismatched manual allocation','Owner',
      'unit019-invalid-allocation-total-0005',
      jsonb_build_array(jsonb_build_object('invoice_id','unit019-manual-2','amount',50))
    );
    raise exception 'TEST_FAILED allocation mismatch was accepted.';
  exception when others then
    if sqlerrm='TEST_FAILED allocation mismatch was accepted.' then raise; end if;
    if sqlerrm<>'Manual invoice allocations must add up exactly to the payment amount.' then raise; end if;
  end;
  begin
    perform public.washdesk_collect_customer_payment(
      'd1901900-0000-4000-8000-000000000006','unit019-manual-customer',651,'Cash',current_date,null,'customer overpayment','Owner',
      'unit019-invalid-customer-overpayment-0006',null
    );
    raise exception 'TEST_FAILED customer overpayment was accepted.';
  exception when others then
    if sqlerrm='TEST_FAILED customer overpayment was accepted.' then raise; end if;
    if sqlerrm<>'Payment exceeds the customer outstanding balance.' then raise; end if;
  end;
end;
$unit019_invalid_manual$;
reset role;

do $unit019_invalid_rollback$
declare v_count integer; v_payload jsonb; v_children integer;
begin
 select count(*) into v_count from public.washdesk_customer_payment_transactions
 where payment_id in (
  'd1901900-0000-4000-8000-000000000003','d1901900-0000-4000-8000-000000000004',
  'd1901900-0000-4000-8000-000000000005','d1901900-0000-4000-8000-000000000006'
 );
 if v_count<>0 then raise exception 'A rejected allocation created a persisted payment header.'; end if;
 select payload into v_payload from public.washdesk_sync where user_id='11111111-1111-4111-8111-111111111111';
 select count(*) into v_children from jsonb_array_elements(v_payload->'payments') p(item)
 where p.item->>'customerPaymentId' in (
  'd1901900-0000-4000-8000-000000000003','d1901900-0000-4000-8000-000000000004',
  'd1901900-0000-4000-8000-000000000005','d1901900-0000-4000-8000-000000000006'
 );
 if v_children<>0 then raise exception 'A rejected allocation created an invoice child payment row.'; end if;
end;
$unit019_invalid_rollback$;

select 'PASS: UNIT-019 ₹2,650 customer outstanding / ₹2,000 FIFO and manual allocation / ₹650 remaining / idempotent single receipt / invoice and cash-bank reconciliation.' as result;
