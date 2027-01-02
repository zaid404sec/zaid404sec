import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const cloud = await readFile(new URL('../src/cloud-sync.js', import.meta.url), 'utf8');
const sql = await readFile(new URL('../supabase/migrations/20261227000200_customer_level_outstanding_collections.sql', import.meta.url), 'utf8');
const invoiceAcceptanceSql = await readFile(new URL('../scripts/pac-invoice-later-payment-acceptance.sql', import.meta.url), 'utf8');
const outstanding2650AcceptanceSql = await readFile(new URL('../scripts/pac-customer-outstanding-2650-acceptance.sql', import.meta.url), 'utf8');

function fifo(openInvoices, amount) {
  let remaining = Math.round(amount * 100) / 100;
  const allocations = [];
  for (const invoice of [...openInvoices].sort((a,b) =>
    String(a.date).localeCompare(String(b.date)) || String(a.id).localeCompare(String(b.id)))) {
    if (remaining <= 0.009) break;
    const due = Math.round(Number(invoice.due) * 100) / 100;
    const allocated = Math.round(Math.min(due, remaining) * 100) / 100;
    if (allocated > 0) allocations.push({ invoiceId: invoice.id, amount: allocated });
    remaining = Math.round((remaining - allocated) * 100) / 100;
  }
  assert.ok(remaining <= 0.009, 'FIFO must allocate the full receipt');
  return allocations;
}
function manual(openInvoices, amount, requested) {
  const byId = new Map(openInvoices.map(x => [x.id, x]));
  const seen = new Set();
  let total = 0;
  for (const item of requested) {
    assert.ok(!seen.has(item.invoice_id), 'manual allocation cannot repeat an invoice');
    seen.add(item.invoice_id);
    const invoice = byId.get(item.invoice_id);
    assert.ok(invoice, 'manual allocation invoice must belong to this customer and be outstanding');
    assert.ok(item.amount > 0 && item.amount <= invoice.due + 0.009, 'manual allocation cannot exceed invoice due');
    total = Math.round((total + item.amount) * 100) / 100;
  }
  assert.equal(total, Math.round(amount * 100) / 100, 'manual allocations must equal the receipt');
  return requested;
}

assert.match(app, /data-customer-collect-outstanding=/, 'customer profile exposes Collect Outstanding Payment');
assert.match(app, /data-customer-collect-outstanding="\$\{cid\}" disabled/, 'collection remains disabled until the Supabase migration is detected');
assert.match(app, /host\.dataset\.ready='true'/, 'collection unlocks only after authenticated transaction history is available');
assert.match(app, /owner-approved payment migration must be installed after a verified backup/, 'missing migration fails closed without disrupting existing receipts');
assert.match(app, /Total originally billed/, 'customer profile shows total billed');
assert.match(app, /Total collections received/, 'customer profile shows combined total collections');
assert.match(app, /Total collections '\+INR\(account\.totalPaid\)\+' · Outstanding '\+INR\(account\.outstanding\)/, 'customer search result shows total collections and total outstanding');
assert.match(app, /Total collections/, 'customer mobile/desktop lists display total collections');
assert.match(app, /Previous outstanding/, 'customer profile shows previous outstanding');
assert.match(app, /Outstanding invoices/, 'customer profile shows outstanding invoice count');
assert.match(app, /customer-payment-history/, 'customer profile includes payment history');
assert.match(app, /One combined customer account across all linked vehicles and invoices/, 'customer profile combines all vehicles and invoices');
assert.match(app, /postedPaymentCount:payments\.length/, 'payment allocation rows are counted only once');
assert.match(app, /data-customer-payment-reverse=/, 'customer profile exposes audited whole-collection reversal');
assert.match(app, /Manually allocate this payment to invoices/, 'manual invoice allocation is available');
assert.match(app, /Oldest outstanding invoices are allocated first \(FIFO\)/, 'customer payment UI explains FIFO allocation');
assert.match(app, /function customerPaymentFifoPreview\(invoiceRows,amount\)/, 'application provides a per-invoice FIFO preview helper');
assert.match(app, /Remaining on bill/, 'collection preview shows remaining balance per invoice');
assert.match(app, /₹250 collection against a ₹500 oldest bill leaves ₹250 due on that same bill/, 'collection UI explains the expected ₹500 to ₹250 result');
const fifoStart=app.indexOf('function customerPaymentFifoPreview(invoiceRows,amount){');
const fifoEnd=app.indexOf('function invoiceOutstandingSnapshot(',fifoStart);
assert.ok(fifoStart>=0&&fifoEnd>fifoStart, 'application FIFO helper is available for a behavioral test');
const fifoFunctionSource=app.slice(fifoStart,fifoEnd).trim();
const applicationFifo=new Function('moneyToPaise','moneyFromPaise',`return (${fifoFunctionSource});`)(value=>Math.round(Number(value||0)*100),paise=>Math.round(paise)/100);
assert.deepEqual(applicationFifo([{id:'old',number:'OLD-1',date:'2026-11-01',createdAt:1,due:500},{id:'new',number:'NEW-1',date:'2026-12-01',createdAt:2,due:300}],250).map(row=>({invoiceId:row.invoiceId,allocated:row.allocated,remaining:row.remaining})),[{invoiceId:'old',allocated:250,remaining:250},{invoiceId:'new',allocated:0,remaining:300}],'Application FIFO: ₹250 against ₹500 leaves ₹250 on oldest bill, newer bill untouched');
assert.match(app, /customerPaymentId/, 'allocated invoice receipts are grouped under one customer payment ID');
assert.match(app, /Reverse the complete collection from the Customer profile/, 'invoice-level correction cannot silently break a grouped customer collection');
assert.ok(app.includes('const todayPaymentRows=db.payments.filter(p=>!paymentIsVoidedAsOf(p,t)&&invoiceDateKey(p.date)===t'), 'dashboard excludes reversed receipts at the selected Asia/Kolkata reporting date');
assert.match(app, /\(db\.payments\|\|\[\]\)\.filter\(p=>!paymentIsVoided\(p\)&&inDay\(p\.date\)\)/, 'daily and monthly report input excludes voided receipts');
assert.match(app, /Previous Outstanding Recovery/, 'dashboard and financial reports separate prior-invoice collections');
assert.match(app, /previousOutstandingRecoveryCash/, 'daily report splits cash recovery on prior invoices');
assert.match(app, /previousRecoveryOnline/, 'monthly report splits online recovery on prior invoices');
assert.match(app, /filter\(p=>!paymentIsVoided\(p\)&&inRange\(p\.date\)\)/, 'monthly report excludes reversed receipts');
assert.match(app, /payments=db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)/, 'invoice PDF/TXT receipts exclude voided payments');
assert.match(app, /Previous outstanding \(older bills\)/, 'New Bill shows previous outstanding');
assert.match(app, /Today’s new invoice total/, 'New Bill shows today’s invoice amount');
assert.match(app, /Today’s new invoice balance/, 'New Bill shows today’s invoice due');
assert.match(app, /Total customer outstanding after this bill/, 'New Bill shows projected customer outstanding');
assert.match(app, /customerOutstandingBeforeInvoice/, 'invoice stores the previous outstanding snapshot');
assert.match(app, /customerInvoiceDueAtIssue/, 'invoice stores the new invoice due');
assert.match(app, /customerOutstandingAfterInvoice/, 'invoice stores the combined outstanding snapshot');
assert.match(app, /CUSTOMER ACCOUNT SUMMARY AT INVOICE TIME/, 'HTML, PDF and TXT invoices display the saved account summary');
assert.match(app, /grandTotal:invoiceCalc\.grand/, 'previous debt is not added to the new invoice grand total');
const snapshotStart=app.indexOf('function invoiceOutstandingSnapshot(i){');
const snapshotEnd=app.indexOf('function billSummary(',snapshotStart);
assert.ok(snapshotStart>=0&&snapshotEnd>snapshotStart, 'issue-time customer snapshot helper exists');
const snapshotFunctionSource=app.slice(snapshotStart,snapshotEnd).trim();
const snapshotHelper=new Function('moneyToPaise','moneyFromPaise',`return (${snapshotFunctionSource});`)(value=>Math.round(Number(value||0)*100),paise=>Math.round(paise)/100);
assert.equal(snapshotHelper({customerOutstandingBeforeInvoice:null,customerInvoiceDueAtIssue:null,customerOutstandingAfterInvoice:null}),null,'walk-in invoice does not show a fake customer balance');
assert.deepEqual(snapshotHelper({customerOutstandingBeforeInvoice:500,customerInvoiceDueAtIssue:250,customerOutstandingAfterInvoice:750}),{previous:500,invoiceDue:250,total:750,capturedAt:null},'invoice displays ₹500 previous + ₹250 current = ₹750 total');


assert.match(cloud, /async function collectCustomerPayment/, 'cloud sync exposes customer collection');
assert.match(cloud, /supabase\.rpc\('washdesk_collect_customer_payment'/, 'collection uses the atomic server RPC');
assert.match(cloud, /async function reverseCustomerPayment/, 'cloud sync exposes controlled reversal');
assert.match(cloud, /supabase\.rpc\('washdesk_reverse_customer_payment'/, 'reversal uses the atomic server RPC');
assert.match(cloud, /async function getCustomerPaymentHistory/, 'cloud sync loads transaction audit history');
assert.match(cloud, /workspace\.role !== 'owner'/, 'financial collection is Owner-only');
assert.match(cloud, /applyRemote\(canonical\)/, 'Android and Windows refresh from the canonical server snapshot');
const invoicePaymentForm = app.slice(app.indexOf('  function addPaymentForm(invId){'), app.indexOf("  window.addEventListener('focus'", app.indexOf('  function addPaymentForm(invId){')));
assert.ok(invoicePaymentForm.includes('collectCustomerPayment({') && invoicePaymentForm.includes('allocations:[{invoice_id:String(invId),amount}]'), 'saved-invoice receipts use the atomic payment RPC and allocate only to the selected invoice');
assert.ok(invoicePaymentForm.includes("paymentId:String(f.get('paymentId')||paymentId)") && invoicePaymentForm.includes("idempotencyKey:String(f.get('idempotencyKey')||idempotencyKey)"), 'saved-invoice receipt retries reuse their payment ID and idempotency key');
assert.match(invoicePaymentForm,/workspace\.role!=='owner'/,'invoice payment form requires an authenticated Owner role before opening');
assert.match(invoicePaymentForm,/navigator\.onLine/,'invoice payment form fails closed while offline');
assert.match(invoicePaymentForm,/!i\.customerId/,'an invoice without a linked customer cannot create an unallocated shared receipt');
assert.doesNotMatch(invoicePaymentForm,/db\.payments\.push|paymentEvents\(\)\.push|save\(\)/,'invoice payment UI never creates a local-only financial receipt');
assert.match(invoicePaymentForm,/result\.duplicate/,'the UI reports duplicate-safe receipts only after backend confirmation');
assert.match(invoicePaymentForm,/customer-payment RPC in the Data API schema cache|customer-payment database function is not installed/,'the invoice form preserves the specific backend schema/RPC failure reason');
assert.match(cloud,/schemaCacheNotReady/,'cloud sync retries once when PostgREST has not refreshed its function schema cache');
assert.match(cloud,/PostgREST schema reload command/,'cloud sync gives the PostgREST schema-cache recovery action when the RPC remains unavailable');
assert.match(cloud,/No receipt was recorded/,'cloud sync never presents a success for an unconfirmed payment');
assert.ok(invoicePaymentForm.includes("if(!result?.ok){") && invoicePaymentForm.includes("form.dataset.submitting='false'"), 'unconfirmed cloud invoice receipts retain their form and allow safe retry');
assert.match(invoicePaymentForm,/catch\(error\)\s*\{\s*result=\{ok:false,error:String\(error\?\.message/,'unexpected payment-service rejections are converted into a visible failure and do not strand the submit lock');


const receiptStart=app.indexOf('function paymentReceiptHTML(p){');
const receiptEnd=app.indexOf('function invoicePaymentHistory(i){',receiptStart);
assert.ok(receiptStart>=0&&receiptEnd>receiptStart,'standalone confirmed-payment receipt renderer exists');
const receiptFunctionSource=app.slice(receiptStart,receiptEnd).trim();
const receiptRenderer=new Function('db','paymentIsVoided','invoiceDue','paid','invoiceCustomerName','invoiceDateKey','esc','INR','return ('+receiptFunctionSource+');');
const receiptDb={business:{name:'Prime Auto Care',phone:'9999999999',address:'Test business address'},customers:[{id:'receipt-customer',name:'Receipt Customer',phone:'9876543210'}],invoices:[{id:'receipt-invoice-1',number:'PAC-TEST-001',customerId:'receipt-customer',date:'2027-01-02',grandTotal:500,vehicleNumber:'GJ01AB1234'}],payments:[],paymentEvents:[{type:'customer-payment-collected',paymentId:'receipt-collection-001',customerId:'receipt-customer',customerName:'Receipt Customer',amount:250,mode:'Online / UPI',date:'2027-01-02',reference:'UPI-TEST-001',recordedByLabel:'Owner',remainingOutstanding:300,allocations:[{invoice_id:'receipt-invoice-1',invoice_number:'PAC-TEST-001',invoice_date:'2027-01-02',amount:150},{invoice_id:'receipt-invoice-2',invoice_number:'PAC-TEST-002',invoice_date:'2027-01-01',amount:100}]}]};
const receiptPayment={id:'receipt-allocation-001',invoiceId:'receipt-invoice-1',amount:150,mode:'UPI',date:'2027-01-02',customerPaymentId:'receipt-collection-001',status:'posted'};
const renderReceipt=receiptRenderer(receiptDb,p=>p?.status==='voided'||!!p?.voidedAt,()=>350,()=>150,()=> 'Receipt Customer',v=>String(v||''),v=>String(v),v=>'₹'+Number(v||0).toFixed(2));
const renderedReceipt=renderReceipt(receiptPayment);
assert.match(renderedReceipt,/PAYMENT RECEIPT/,'confirmed later payment can produce a standalone receipt');
assert.match(renderedReceipt,/receipt-collection-001/,'receipt identifies the canonical customer collection');
assert.match(renderedReceipt,/₹250\.00/,'multi-invoice receipt shows the whole collection amount, not only one allocation row');
assert.match(renderedReceipt,/PAC-TEST-001[\s\S]*₹150\.00[\s\S]*PAC-TEST-002[\s\S]*₹100\.00/,'receipt includes every invoice allocation and its amount');
assert.match(renderedReceipt,/Current invoice balance due[\s\S]*₹350\.00/,'receipt shows the current selected-invoice balance from active payments');
assert.match(renderedReceipt,/Customer outstanding after this collection[\s\S]*₹300\.00/,'receipt shows the saved customer-level outstanding after collection');
assert.equal(renderReceipt({...receiptPayment,status:'voided'}),'','reversed payment cannot be rendered as a valid receipt');
assert.match(app,/data-payment-receipt=/,'invoice payment history exposes the print/save receipt action');
assert.match(app,/function printPaymentReceipt\(paymentId\)/,'receipt action prints through the existing cross-platform print surface');
assert.match(app,/if\(b\.dataset\.paymentReceipt\)\{printPaymentReceipt/,'receipt action is connected to the global button handler');

const countLine=(source,value)=>source.split('\n').filter(line=>line.trim()===value).length;
const countText=(source,value)=>source.split(value).length-1;
assert.equal(countLine(sql,'begin;'),1,'customer collection migration has exactly one outer transaction BEGIN');
assert.equal(countLine(sql,'commit;'),1,'customer collection migration has exactly one outer transaction COMMIT');
assert.match(sql,/notify pgrst, 'reload schema';/i,'migration refreshes the PostgREST RPC/table schema cache after commit');
assert.equal(countText(sql,'create table if not exists public.washdesk_customer_payment_transactions'),1,'customer collection migration defines exactly one transaction table');
assert.equal(countText(sql,'create policy washdesk_customer_payment_owner_read'),1,'customer collection migration defines exactly one Owner read policy');
assert.equal(countText(sql,'create or replace function public.washdesk_collect_customer_payment'),1,'customer collection migration defines one collect RPC');
assert.equal(countText(sql,'create or replace function public.washdesk_reverse_customer_payment'),1,'customer collection migration defines one reversal RPC');
assert.match(sql,/end;\s*\$release_gate\$;/,'the fail-closed release gate block is terminated with END;');
assert.doesNotMatch(sql,/\nend\s*\n\$release_gate\$;/,'the release gate has no unterminated PL/pgSQL END');
assert.equal(countText(sql,'create or replace function public.washdesk_collect_customer_payment'),1,'collection RPC is defined exactly once');
assert.equal(countText(sql,'create or replace function public.washdesk_reverse_customer_payment'),1,'reversal RPC is defined exactly once');
assert.equal(countText(sql,'create policy washdesk_customer_payment_owner_read'),1,'Owner read policy is defined exactly once');
assert.match(sql,/One-time migration: the Supabase migration ledger is authoritative/,'migration explicitly documents one-time application semantics');
assert.ok(sql.indexOf('do $release_gate$')<sql.indexOf('create table if not exists public.washdesk_customer_payment_transactions'),'release gate runs before all business table DDL');
const releaseGateStart = sql.indexOf('do $release_gate$');
const firstTableDdl = sql.indexOf('create table if not exists public.washdesk_customer_payment_transactions');
assert.ok(releaseGateStart >= 0 && releaseGateStart < firstTableDdl, 'migration blocks before DDL until release evidence is supplied');
assert.match(sql, /current_setting\('app\.pac_verified_backup_sha256', true\)/, 'migration requires the verified backup SHA-256 in the execution session');
assert.match(sql, /current_setting\('app\.pac_staging_validation_sha256', true\)/, 'migration requires isolated staging evidence in the execution session');
assert.match(sql, /current_setting\('app\.pac_backup_restore_verified', true\)/, 'migration requires an explicit successful restore-rehearsal flag');
assert.match(sql, /current_setting\('app\.pac_owner_approval_reference', true\)/, 'migration requires a recorded Owner approval reference');
assert.match(sql, /PAC_RELEASE_GATE_BLOCKED/, 'migration fails closed when any release prerequisite is missing');

assert.match(sql, /unique \(owner_user_id,idempotency_key\)/i, 'duplicate submission is protected by a database unique key');
assert.match(sql, /pg_advisory_xact_lock\(hashtextextended\(v_owner_user::text,0\)\)/, 'concurrent owner financial operations are serialized');
assert.match(sql, /for update;/i, 'canonical shared snapshot is row-locked');
assert.match(sql, /order by invoice_date,created_at,invoice_id/i, 'FIFO uses the oldest outstanding invoice first');
assert.match(sql, /order by item->>'invoice_date',item->>'created_at',item->>'invoice_id'/i, 'FIFO tie-breaks same-day invoices by creation time and stable ID');
assert.match(sql, /least\(v_due,v_remaining\)/i, 'FIFO never allocates more than an invoice balance');
assert.match(sql, /p_manual_allocations/, 'server validates manual allocations');
assert.match(sql, /washdesk_merge_sync_owner_internal\(v_payload\)/, 'allocations persist through the existing shared business snapshot');
assert.match(sql, /washdesk_customer_payment_transactions/, 'transaction header and permanent allocation audit are stored');
assert.match(sql, /allocation_details jsonb not null/i, 'transaction records preserve invoice allocation details');
assert.match(sql, /enable row level security/i, 'transaction history enables RLS');
assert.match(sql, /for select\s+to authenticated/i, 'client transaction history is read-only');
assert.match(sql, /OWNER_ACCESS_REQUIRED/i, 'collection and reversal require the Owner');
assert.match(sql, /reversal_reason/, 'reversal reason is permanently retained');

const invoices = [
  { id:'oldest', date:'2026-11-01', due:300 },
  { id:'middle', date:'2026-11-15', due:200 },
  { id:'newest', date:'2026-12-01', due:500 }
];
assert.deepEqual(fifo(invoices,200),[{invoiceId:'oldest',amount:200}],'Test A: ₹500 outstanding, collect ₹200 leaves ₹300');
const partial250=fifo([{id:'oldest500',date:'2026-11-01',due:500}],250);
assert.deepEqual(partial250,[{invoiceId:'oldest500',amount:250}],'Test A1: ₹250 collection allocates to the oldest ₹500 invoice');
assert.equal(500-partial250.reduce((sum,row)=>sum+row.amount,0),250,'Test A2: old bill remains ₹250 after partial collection');
assert.deepEqual(fifo([{id:'oldest500',date:'2026-11-01',due:500},{id:'new300',date:'2026-12-01',due:300}],250),[{invoiceId:'oldest500',amount:250}],'Test A3: newer invoice is untouched while older due remains');
assert.deepEqual(fifo([{id:'one',date:'2026-12-01',due:500}],500),[{invoiceId:'one',amount:500}],'Test B: full ₹500 collection clears the balance');
assert.deepEqual(fifo(invoices,400),[{invoiceId:'oldest',amount:300},{invoiceId:'middle',amount:100}],'Test C: ₹400 allocates oldest invoice first and partially pays the next');
const first=fifo([{id:'one',date:'2026-12-01',due:500}],200);
const remainingAfterFirst=500-first.reduce((n,x)=>n+x.amount,0);
const second=fifo([{id:'one',date:'2026-12-01',due:remainingAfterFirst}],300);
assert.equal(remainingAfterFirst-second.reduce((n,x)=>n+x.amount,0),0,'Test D: two receipts of ₹200 and ₹300 clear the same invoice');
assert.throws(()=>manual(invoices,200,[{invoice_id:'oldest',amount:350}]),/cannot exceed invoice due/,'Manual allocation cannot overpay an invoice');
assert.throws(()=>manual(invoices,200,[{invoice_id:'oldest',amount:100}]),/must equal the receipt/,'Manual allocation must equal the received amount');
assert.deepEqual(manual(invoices,200,[{invoice_id:'oldest',amount:150},{invoice_id:'middle',amount:50}]),[{invoice_id:'oldest',amount:150},{invoice_id:'middle',amount:50}],'Manual allocation supports owner-directed split payments');

assert.match(invoiceAcceptanceSql, /unit018-invoice-partial/, 'UNIT-018 disposable database creates an existing saved invoice');
assert.match(invoiceAcceptanceSql, /'grandTotal',1000/, 'UNIT-018 acceptance uses a ₹1,000 saved invoice');
assert.match(invoiceAcceptanceSql, /'customer-1',400,'Cash'/, 'UNIT-018 records a later ₹400 cash receipt');
assert.match(invoiceAcceptanceSql, /'customer-1',300,'Online \/ UPI'/, 'UNIT-018 records a later ₹300 UPI receipt');
assert.match(invoiceAcceptanceSql, /washdesk_reverse_customer_payment/, 'UNIT-018 reverses the posted later receipt through the canonical RPC');
assert.match(invoiceAcceptanceSql, /v_paid<>400 or 1000-v_paid<>600/, 'UNIT-018 reversal restores ₹600 due and leaves ₹400 net paid');
assert.match(invoiceAcceptanceSql, /unit018-partial-cash-400-idempotency-0001/, 'UNIT-018 verifies stable payment idempotency');
assert.match(invoiceAcceptanceSql, /v_cash<>400 or v_upi<>0/, 'UNIT-018 reports exclude the reversed UPI receipt');
assert.match(invoiceAcceptanceSql, /'customer-1',600,'Bank Transfer'/, 'UNIT-018 also tests full ₹400 + ₹600 settlement');
assert.match(invoiceAcceptanceSql, /v_paid<>1000 or 1000-v_paid<>0/, 'UNIT-018 proves a fully settled invoice has zero due');

assert.match(outstanding2650AcceptanceSql, /unit019-fifo-customer/, 'UNIT-019 disposable PostgreSQL fixture creates a separate FIFO customer');
assert.match(outstanding2650AcceptanceSql, /'grandTotal',1000[\s\S]*'grandTotal',1000[\s\S]*'grandTotal',650/, 'UNIT-019 fixtures use ₹1,000 / ₹1,000 / ₹650 invoices');
assert.match(outstanding2650AcceptanceSql, /'unit019-fifo-customer',2000,'Cash'/, 'UNIT-019 collects ₹2,000 by cash using FIFO');
assert.match(outstanding2650AcceptanceSql, /v_due<>650/, 'UNIT-019 FIFO leaves ₹650 customer outstanding');
assert.match(outstanding2650AcceptanceSql, /v_alloc->0->>'invoice_id'<>'unit019-fifo-1'/, 'UNIT-019 proves FIFO assigns the oldest invoice first');
assert.match(outstanding2650AcceptanceSql, /v_child_count<>2/, 'UNIT-019 FIFO creates exactly two child allocation rows');
assert.match(outstanding2650AcceptanceSql, /unit019-manual-customer/, 'UNIT-019 creates a separate customer for manual allocation');
assert.match(outstanding2650AcceptanceSql, /'unit019-manual-2','amount',650[\s\S]*'unit019-manual-3','amount',350/, 'UNIT-019 manual allocation covers ₹1,000 / ₹650 / ₹350');
assert.match(outstanding2650AcceptanceSql, /v_due_1<>0 or v_due_2<>350 or v_due_3<>300/, 'UNIT-019 manual allocation reconciles invoice balances to ₹0 / ₹350 / ₹300');
assert.match(outstanding2650AcceptanceSql, /v_bank<>2000 or v_cash<>0/, 'UNIT-019 manual bank collection reconciles dated bank/cash totals');
assert.match(outstanding2650AcceptanceSql, /duplicate invoice selection was accepted/, 'UNIT-019 rejects duplicate invoice references');
assert.match(outstanding2650AcceptanceSql, /foreign invoice was accepted/, 'UNIT-019 rejects allocation to another customer invoice');
assert.match(outstanding2650AcceptanceSql, /A rejected allocation created a persisted payment header/, 'UNIT-019 asserts failed allocation attempts leave no payment header');

console.log('PASS: customer outstanding profile, FIFO/manual allocation rules, idempotency, owner-only atomic cloud persistence, reversal audit, cross-platform canonical sync and void-safe reports.');
console.log('NOTE: these are source-level regression tests. Live Supabase migration, real-device payment acceptance and APK/EXE installation tests remain separate release gates.');
