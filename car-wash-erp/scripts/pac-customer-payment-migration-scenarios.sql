-- Transactional test scenarios for the payment RPC on disposable CI PostgreSQL.
-- All writes are rolled back at the end of this file.
begin;
select set_config('request.jwt.claim.sub','a1111111-1111-4111-8111-111111111111',true);

do $test$
declare
  r jsonb;
  duplicate_result jsonb;
  reversed_result jsonb;
  allocations jsonb;
  n integer;
  due numeric;
  caught boolean := false;
begin
  -- Test A: ₹500 due, ₹200 online. The remaining customer and invoice due is ₹300.
  r := public.washdesk_collect_customer_payment(
    'c3333333-3333-4333-8333-333333333331','cust-a',200,
    'Online / UPI','2026-12-27','A-UPI-001','Partial collection','Owner',
    'test-payment-a-0001',null
  );
  if (r->>'previous_outstanding')::numeric <> 500
     or (r->>'remaining_outstanding')::numeric <> 300
     or r->'allocations'->0->>'invoice_id' <> 'inv-a1'
     or (r->'allocations'->0->>'amount')::numeric <> 200 then
    raise exception 'Test A failed: partial online collection did not leave ₹300 outstanding: %',r;
  end if;

  -- Test B: ₹500 due, ₹500 cash. Balance is cleared.
  r := public.washdesk_collect_customer_payment(
    'c3333333-3333-4333-8333-333333333332','cust-b',500,
    'Cash','2026-12-27','B-CASH-001','Full collection','Owner',
    'test-payment-b-0001',null
  );
  if (r->>'remaining_outstanding')::numeric <> 0
     or (r->'allocations'->0->>'amount')::numeric <> 500 then
    raise exception 'Test B failed: full cash collection did not clear the balance: %',r;
  end if;

  -- Test C: ₹1,500 due over two invoices. ₹400 must allocate to the oldest first.
  r := public.washdesk_collect_customer_payment(
    'c3333333-3333-4333-8333-333333333333','cust-c',400,
    'Bank Transfer','2026-12-27','C-BANK-001','FIFO collection','Owner',
    'test-payment-c-0001',null
  );
  allocations := r->'allocations';
  if (r->>'previous_outstanding')::numeric <> 1500
     or (r->>'remaining_outstanding')::numeric <> 1100
     or jsonb_array_length(allocations) <> 1
     or allocations->0->>'invoice_id' <> 'inv-c1'
     or (allocations->0->>'amount')::numeric <> 400
     or (allocations->0->>'remaining_invoice_due')::numeric <> 100 then
    raise exception 'Test C failed: FIFO / partial invoice allocation was incorrect: %',r;
  end if;

  -- Test D: ₹500 due, collect ₹200 today and ₹300 tomorrow.
  r := public.washdesk_collect_customer_payment(
    'c3333333-3333-4333-8333-333333333341','cust-d',200,
    'Cash','2026-12-26','D-CASH-001','First partial','Owner',
    'test-payment-d-0001',null
  );
  if (r->>'remaining_outstanding')::numeric <> 300 then
    raise exception 'Test D1 failed: first partial payment did not leave ₹300: %',r;
  end if;
  r := public.washdesk_collect_customer_payment(
    'c3333333-3333-4333-8333-333333333342','cust-d',300,
    'Online / UPI','2026-12-27','D-UPI-002','Final payment','Owner',
    'test-payment-d-0002',null
  );
  if (r->>'remaining_outstanding')::numeric <> 0 then
    raise exception 'Test D2 failed: second payment did not clear the customer balance: %',r;
  end if;
  duplicate_result := public.washdesk_collect_customer_payment(
    'c3333333-3333-4333-8333-333333333342','cust-d',300,
    'Online / UPI','2026-12-27','D-UPI-002','Final payment','Owner',
    'test-payment-d-0002',null
  );
  if coalesce((duplicate_result->>'duplicate')::boolean,false) is not true then
    raise exception 'Test E failed: repeated idempotency key was not recognised as a duplicate: %',duplicate_result;
  end if;
  select count(*) into n
  from public.washdesk_customer_payment_transactions
  where customer_id='cust-d' and status='posted';
  if n <> 2 then
    raise exception 'Test E failed: expected two distinct posted receipts, found %',n;
  end if;

  -- Controlled reversal voids the original allocation and preserves the audit row.
  reversed_result := public.washdesk_reverse_customer_payment(
    'c3333333-3333-4333-8333-333333333342','Owner-approved test reversal'
  );
  if coalesce(reversed_result->>'ok','false') <> 'true' then
    raise exception 'Test reversal failed: %',reversed_result;
  end if;
  select count(*) into n
  from public.washdesk_customer_payment_transactions
  where payment_id='c3333333-3333-4333-8333-333333333342' and status='reversed';
  if n <> 1 then
    raise exception 'Test reversal failed: financial transaction was not retained as reversed.';
  end if;
  select count(*) into n
  from public.washdesk_sync s,
       lateral jsonb_array_elements(s.payload->'payments') p(item)
  where s.user_id='a1111111-1111-4111-8111-111111111111'
    and p.item->>'customerPaymentId'='c3333333-3333-4333-8333-333333333342'
    and p.item->>'status'='voided';
  if n <> 1 then
    raise exception 'Test reversal failed: invoice payment row was not voided with an audit reason.';
  end if;

  -- Manual allocation: distribute ₹300 across two invoices without overallocating either.
  r := public.washdesk_collect_customer_payment(
    'c3333333-3333-4333-8333-333333333351','cust-m',300,
    'Other','2026-12-27','M-MANUAL-001','Manual split','Owner',
    'test-payment-m-0001',
    '[{"invoice_id":"inv-m1","amount":100},{"invoice_id":"inv-m2","amount":200}]'::jsonb
  );
  allocations := r->'allocations';
  if jsonb_array_length(allocations) <> 2
     or (allocations->0->>'amount')::numeric <> 100
     or (allocations->1->>'amount')::numeric <> 200
     or (r->>'remaining_outstanding')::numeric <> 200 then
    raise exception 'Manual allocation scenario failed: %',r;
  end if;

  -- A one-paise excess must be rejected and must not create an audit transaction.
  begin
    perform public.washdesk_collect_customer_payment(
      'c3333333-3333-4333-8333-333333333361','cust-e',500.01,
      'Cash','2026-12-27','E-OVER-001','Overpayment guard','Owner',
      'test-payment-e-0001',null
    );
    raise exception 'Test overpayment failed: ₹500.01 was accepted against ₹500.00.';
  exception when raise_exception then
    if sqlerrm <> 'Payment exceeds the customer outstanding balance.' then
      raise;
    end if;
    caught := true;
  end;
  if not caught then
    raise exception 'Test overpayment failed: the expected rejection was not observed.';
  end if;
  select count(*) into n
  from public.washdesk_customer_payment_transactions
  where customer_id='cust-e';
  if n <> 0 then
    raise exception 'Test overpayment failed: rejected payment created a transaction row.';
  end if;

  raise notice 'PASS: A partial ₹200 online payment leaves ₹300 due.';
  raise notice 'PASS: B full ₹500 cash payment clears the balance.';
  raise notice 'PASS: C ₹400 FIFO split allocates to the oldest invoice and preserves a partial balance.';
  raise notice 'PASS: D two collections clear the customer; duplicate idempotency does not add a receipt.';
  raise notice 'PASS: payment reversal voids the invoice payment and retains the transaction audit.';
  raise notice 'PASS: manual allocation splits a receipt across two invoices.';
  raise notice 'PASS: one-paise overpayment is rejected without creating financial history.';
end
$test$;

rollback;
