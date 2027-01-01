-- UNIT-018: exact saved-invoice later-payment acceptance on the disposable DB.
-- Run only after the existing migration test and its isolated Owner/RLS fixtures.
update public.washdesk_sync
set payload = jsonb_set(
  payload, '{invoices}', payload->'invoices' || jsonb_build_array(
    jsonb_build_object('id','unit018-invoice-partial','number','UNIT018-PARTIAL','date',current_date::text,'createdAt',9001,'grandTotal',1000,'customerId','customer-1','cancelled',false,'complimentary',false),
    jsonb_build_object('id','unit018-invoice-settled','number','UNIT018-SETTLED','date',current_date::text,'createdAt',9002,'grandTotal',1000,'customerId','customer-1','cancelled',false,'complimentary',false)
  ), true
)
where user_id='11111111-1111-4111-8111-111111111111';

do $unit018_initial_due$
declare v_payload jsonb; v_count integer;
begin
 select payload into v_payload from public.washdesk_sync where user_id='11111111-1111-4111-8111-111111111111';
 select count(*) into v_count from jsonb_array_elements(v_payload->'payments') as rows(item)
 where item->>'invoiceId'='unit018-invoice-partial';
 if v_count<>0 then raise exception 'Saved ₹1,000 invoice must begin with no receipt rows.'; end if;
 if (select (item->>'grandTotal')::numeric from jsonb_array_elements(v_payload->'invoices') as rows(item) where item->>'id'='unit018-invoice-partial')<>1000 then
   raise exception 'Saved invoice initial balance is not ₹1,000.';
 end if;
end;
$unit018_initial_due$;

-- ₹1,000 saved invoice: receive ₹400 and then ₹300, leaving ₹300 due.
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
select public.washdesk_collect_customer_payment(
 'd1801800-0000-4000-8000-000000000001','customer-1',400,'Cash',current_date,'UNIT018-CASH-400','first partial later payment','Owner','unit018-partial-cash-400-idempotency-0001',
 jsonb_build_array(jsonb_build_object('invoice_id','unit018-invoice-partial','amount',400))
);
do $unit018_retry_first$
declare v_result jsonb; v_count integer;
begin
 v_result:=public.washdesk_collect_customer_payment(
  'd1801800-0000-4000-8000-000000000001','customer-1',400,'Cash',current_date,'UNIT018-CASH-400','retry first partial receipt','Owner','unit018-partial-cash-400-idempotency-0001',
  jsonb_build_array(jsonb_build_object('invoice_id','unit018-invoice-partial','amount',400))
 );
 if coalesce((v_result->>'duplicate')::boolean,false) is not true then raise exception 'The same ₹400 receipt retry was not recognized.'; end if;
 select count(*) into v_count from public.washdesk_customer_payment_transactions where idempotency_key='unit018-partial-cash-400-idempotency-0001';
 if v_count<>1 then raise exception 'Retry created a duplicate receipt header.'; end if;
end;
$unit018_retry_first$;
select public.washdesk_collect_customer_payment(
 'd1801800-0000-4000-8000-000000000002','customer-1',300,'Online / UPI',current_date,'UNIT018-UPI-300','second partial later payment','Owner','unit018-partial-upi-300-idempotency-0002',
 jsonb_build_array(jsonb_build_object('invoice_id','unit018-invoice-partial','amount',300))
);
reset role;

do $unit018_due_300$
declare v_payload jsonb; v_paid numeric;
begin
 select payload into v_payload from public.washdesk_sync where user_id='11111111-1111-4111-8111-111111111111';
 select coalesce(sum(public.washdesk_safe_number(item->>'amount')),0) into v_paid
 from jsonb_array_elements(v_payload->'payments') as rows(item)
 where item->>'invoiceId'='unit018-invoice-partial' and coalesce(item->>'status','posted')<>'voided' and nullif(item->>'voidedAt','') is null;
 if v_paid<>700 or 1000-v_paid<>300 then raise exception '₹400 + ₹300 must leave net paid ₹700 and due ₹300; got paid %, due %',v_paid,1000-v_paid; end if;
end;
$unit018_due_300$;

-- Reverse the ₹300 receipt; retrying either action must not duplicate or re-post it.
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
select public.washdesk_reverse_customer_payment('d1801800-0000-4000-8000-000000000002','UNIT-018 reversal test of UPI receipt');
do $unit018_reversal_retry$
declare v_result jsonb; v_count integer;
begin
 v_result:=public.washdesk_reverse_customer_payment('d1801800-0000-4000-8000-000000000002','UNIT-018 reversal test of UPI receipt');
 if coalesce((v_result->>'duplicate')::boolean,false) is not true then raise exception 'Repeat reversal was not idempotent.'; end if;
 v_result:=public.washdesk_collect_customer_payment(
  'd1801800-0000-4000-8000-000000000002','customer-1',300,'Online / UPI',current_date,'UNIT018-UPI-300','retry reversed receipt','Owner','unit018-partial-upi-300-idempotency-0002',
  jsonb_build_array(jsonb_build_object('invoice_id','unit018-invoice-partial','amount',300))
 );
 if coalesce((v_result->>'duplicate')::boolean,false) is not true then raise exception 'Retry after reversal did not return the original receipt.'; end if;
 select count(*) into v_count from public.washdesk_customer_payment_transactions
 where payment_id='d1801800-0000-4000-8000-000000000002' and status='reversed';
 if v_count<>1 then raise exception 'Reversed receipt history was not retained exactly once.'; end if;
end;
$unit018_reversal_retry$;
reset role;

do $unit018_reconcile_partial$
declare v_payload jsonb; v_paid numeric; v_cash numeric; v_upi numeric; v_rows integer; v_events integer;
begin
 select payload into v_payload from public.washdesk_sync where user_id='11111111-1111-4111-8111-111111111111';
 select coalesce(sum(public.washdesk_safe_number(item->>'amount')),0) into v_paid
 from jsonb_array_elements(v_payload->'payments') as rows(item)
 where item->>'invoiceId'='unit018-invoice-partial' and coalesce(item->>'status','posted')<>'voided' and nullif(item->>'voidedAt','') is null;
 if v_paid<>400 or 1000-v_paid<>600 then raise exception 'After reversal, net paid must be ₹400 and due ₹600; got paid %, due %',v_paid,1000-v_paid; end if;
 select count(*) into v_rows from jsonb_array_elements(v_payload->'payments') as rows(item) where item->>'invoiceId'='unit018-invoice-partial';
 if v_rows<>2 then raise exception 'Invoice payment history did not preserve both receipt rows.'; end if;
 select count(*) into v_events from jsonb_array_elements(v_payload->'paymentEvents') as rows(item)
 where item->>'paymentId'='d1801800-0000-4000-8000-000000000002' and item->>'type'='customer-payment-reversed';
 if v_events<>1 then raise exception 'Payment reversal event must be recorded once in the audit history.'; end if;
 select coalesce(sum(public.washdesk_safe_number(item->>'amount')),0) into v_cash
 from jsonb_array_elements(v_payload->'payments') as rows(item)
 where item->>'invoiceId'='unit018-invoice-partial' and item->>'mode'='Cash' and coalesce(item->>'status','posted')<>'voided' and nullif(item->>'voidedAt','') is null;
 select coalesce(sum(public.washdesk_safe_number(item->>'amount')),0) into v_upi
 from jsonb_array_elements(v_payload->'payments') as rows(item)
 where item->>'invoiceId'='unit018-invoice-partial' and item->>'mode'='UPI' and coalesce(item->>'status','posted')<>'voided' and nullif(item->>'voidedAt','') is null;
 if v_cash<>400 or v_upi<>0 then raise exception 'Daily cash/UPI report included reversed receipt: cash %, UPI %',v_cash,v_upi; end if;
 if (select status from public.washdesk_customer_payment_transactions where payment_id='d1801800-0000-4000-8000-000000000001')<>'posted' then raise exception 'The ₹400 receipt should remain posted.'; end if;
 if (select status from public.washdesk_customer_payment_transactions where payment_id='d1801800-0000-4000-8000-000000000002')<>'reversed' then raise exception 'The ₹300 receipt should remain in history as reversed.'; end if;
end;
$unit018_reconcile_partial$;

-- Separate ₹1,000 saved invoice full settlement: ₹400 cash + ₹600 bank = due zero.
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
select public.washdesk_collect_customer_payment(
 'd1801800-0000-4000-8000-000000000003','customer-1',400,'Cash',current_date,'UNIT018-SETTLE-CASH-400','settlement first receipt','Owner','unit018-settled-cash-400-idempotency-0003',
 jsonb_build_array(jsonb_build_object('invoice_id','unit018-invoice-settled','amount',400))
);
select public.washdesk_collect_customer_payment(
 'd1801800-0000-4000-8000-000000000004','customer-1',600,'Bank Transfer',current_date,'UNIT018-SETTLE-BANK-600','settlement final receipt','Owner','unit018-settled-bank-600-idempotency-0004',
 jsonb_build_array(jsonb_build_object('invoice_id','unit018-invoice-settled','amount',600))
);
reset role;

do $unit018_reconcile_settled$
declare v_payload jsonb; v_paid numeric; v_cash numeric; v_bank numeric; v_rows integer;
begin
 select payload into v_payload from public.washdesk_sync where user_id='11111111-1111-4111-8111-111111111111';
 select coalesce(sum(public.washdesk_safe_number(item->>'amount')),0) into v_paid
 from jsonb_array_elements(v_payload->'payments') as rows(item)
 where item->>'invoiceId'='unit018-invoice-settled' and coalesce(item->>'status','posted')<>'voided' and nullif(item->>'voidedAt','') is null;
 if v_paid<>1000 or 1000-v_paid<>0 then raise exception '₹400 + ₹600 must settle the second ₹1,000 invoice; paid %, due %',v_paid,1000-v_paid; end if;
 select count(*) into v_rows from jsonb_array_elements(v_payload->'payments') as rows(item) where item->>'invoiceId'='unit018-invoice-settled' and coalesce(item->>'status','posted')='posted';
 if v_rows<>2 then raise exception 'Settled invoice history must contain exactly two posted receipts.'; end if;
 select coalesce(sum(public.washdesk_safe_number(item->>'amount')),0) into v_cash from jsonb_array_elements(v_payload->'payments') as rows(item) where item->>'invoiceId'='unit018-invoice-settled' and item->>'mode'='Cash' and coalesce(item->>'status','posted')='posted';
 select coalesce(sum(public.washdesk_safe_number(item->>'amount')),0) into v_bank from jsonb_array_elements(v_payload->'payments') as rows(item) where item->>'invoiceId'='unit018-invoice-settled' and item->>'mode'='Bank Transfer' and coalesce(item->>'status','posted')='posted';
 if v_cash<>400 or v_bank<>600 then raise exception 'Daily cash/bank totals must show ₹400 / ₹600; got ₹% / ₹%',v_cash,v_bank; end if;
end;
$unit018_reconcile_settled$;

select 'PASS: UNIT-018 saved-invoice ₹1,000 later-payment, partial balance, reversal, idempotent retry, history and daily cash/bank reconciliation.' as result;
