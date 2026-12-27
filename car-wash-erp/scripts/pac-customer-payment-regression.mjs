import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const cloud = await readFile(new URL('../src/cloud-sync.js', import.meta.url), 'utf8');
const sql = await readFile(new URL('../supabase/migrations/20261227000200_customer_level_outstanding_collections.sql', import.meta.url), 'utf8');

function cents(value) {
  const number = Number(value);
  assert.ok(Number.isFinite(number), 'currency value must be finite');
  return Math.round((number + Number.EPSILON) * 100);
}
function fifo(openInvoices, amount) {
  let remaining = cents(amount);
  const allocations = [];
  for (const invoice of [...openInvoices].sort((a,b) =>
    String(a.date).localeCompare(String(b.date)) || String(a.id).localeCompare(String(b.id)))) {
    if (remaining === 0) break;
    const due = cents(invoice.due);
    const allocated = Math.min(due, remaining);
    if (allocated > 0) allocations.push({ invoiceId: invoice.id, amount: allocated / 100 });
    remaining -= allocated;
  }
  assert.equal(remaining, 0, 'FIFO must allocate the full receipt with no fractional-paisa remainder');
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
    assert.ok(cents(item.amount) > 0 && cents(item.amount) <= cents(invoice.due), 'manual allocation cannot exceed invoice due');
    total += cents(item.amount);
  }
  assert.equal(total, cents(amount), 'manual allocations must equal the receipt exactly to the paise');
  return requested;
}

assert.match(app, /data-customer-collect-outstanding=/, 'customer profile exposes Collect Outstanding Payment');
assert.match(app, /amount>due/, 'app blocks a receipt above the exact invoice/customer balance');
assert.doesNotMatch(app, /amount>due\+0\.009|amount>due\+\.009/, 'app does not use an overpayment tolerance');
assert.match(app, /data-customer-collect-outstanding="\$\{cid\}" disabled/, 'collection remains disabled until the Supabase migration is detected');
assert.match(app, /host\.dataset\.ready='true'/, 'collection unlocks only after authenticated transaction history is available');
assert.match(app, /owner-approved payment migration must be installed after a verified backup/, 'missing migration fails closed without disrupting existing receipts');
assert.match(app, /Total originally billed/, 'customer profile shows total billed');
assert.match(app, /Total amount paid/, 'customer profile shows total paid');
assert.match(app, /Previous outstanding/, 'customer profile shows previous outstanding');
assert.match(app, /Outstanding invoices/, 'customer profile shows outstanding invoice count');
assert.match(app, /customer-payment-history/, 'customer profile includes payment history');
assert.match(app, /data-customer-payment-reverse=/, 'customer profile exposes audited whole-collection reversal');
assert.match(app, /Manually allocate this payment to invoices/, 'manual invoice allocation is available');
assert.match(app, /Oldest outstanding invoices are allocated first \(FIFO\)/, 'customer payment UI explains FIFO allocation');
assert.match(app, /customerPaymentId/, 'allocated invoice receipts are grouped under one customer payment ID');
assert.match(app, /Reverse the complete collection from the Customer profile/, 'invoice-level correction cannot silently break a grouped customer collection');
assert.match(app, /!paymentIsVoided\(p\).*invoiceDateKey\(p\.date\)===t/, 'dashboard excludes voided receipts from daily collection totals');
assert.match(app, /\(db\.payments\|\|\[\]\)\.filter\(p=>!paymentIsVoided\(p\)&&inDay\(p\.date\)\)/, 'daily and monthly report input excludes voided receipts');
assert.match(app, /Previous Outstanding Recovery/, 'dashboard and financial reports separate prior-invoice collections');
assert.match(app, /previousOutstandingRecoveryCash/, 'daily report splits cash recovery on prior invoices');
assert.match(app, /previousRecoveryOnline/, 'monthly report splits online recovery on prior invoices');
assert.match(app, /filter\(p=>!paymentIsVoided\(p\)&&inRange\(p\.date\)\)/, 'monthly report excludes reversed receipts');
assert.match(app, /payments=db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)/, 'invoice PDF/TXT receipts exclude voided payments');

assert.match(cloud, /async function collectCustomerPayment/, 'cloud sync exposes customer collection');
assert.match(cloud, /supabase\.rpc\('washdesk_collect_customer_payment'/, 'collection uses the atomic server RPC');
assert.match(cloud, /async function reverseCustomerPayment/, 'cloud sync exposes controlled reversal');
assert.match(cloud, /supabase\.rpc\('washdesk_reverse_customer_payment'/, 'reversal uses the atomic server RPC');
assert.match(cloud, /async function getCustomerPaymentHistory/, 'cloud sync loads transaction audit history');
assert.match(cloud, /workspace\.role !== 'owner'/, 'financial collection is Owner-only');
assert.match(cloud, /applyRemote\(canonical\)/, 'Android and Windows refresh from the canonical server snapshot');

assert.match(sql, /unique \(owner_user_id,idempotency_key\)/i, 'duplicate submission is protected by a database unique key');
assert.match(sql, /pg_advisory_xact_lock\(hashtextextended\(v_owner_user::text,0\)\)/, 'concurrent owner financial operations are serialized');
assert.match(sql, /for update;/i, 'canonical shared snapshot is row-locked');
assert.match(sql, /order by invoice_date,created_at,invoice_id/i, 'FIFO uses the oldest outstanding invoice first');
assert.ok(sql.includes("when coalesce(inv.item->>'date','') ~ '^\\d{4}-\\d{2}-\\d{2}'"), 'FIFO normalises ISO invoice dates before comparing dates');
assert.match(sql, /order by item->>'invoice_date',public\.washdesk_safe_number\(item->>'created_at'\),item->>'invoice_id'/i, 'FIFO tie-breaks same-day invoices by numeric creation time and stable ID');
assert.match(sql, /least\(v_due,v_remaining\)/i, 'FIFO never allocates more than an invoice balance');
assert.match(sql, /if v_amount > v_total_due then/i, 'server rejects even a one-paise overpayment');
assert.equal((sql.match(/create or replace function public\\.washdesk_(?:collect|reverse)_customer_payment\\(/g)||[]).length,2,'migration must define exactly one collection RPC and one reversal RPC');
assert.equal((sql.match(/^commit;$/gim)||[]).length,1,'migration must end with exactly one COMMIT');
assert.match(sql,/end as invoice_date,\\s*coalesce\\(public\\.washdesk_safe_number\\(inv\\.item->>'createdAt'\\),0\\) as created_at,/i,'FIFO invoice date and numeric creation-time projection must be complete');
assert.match(sql,/then to_char\\([\\s\\S]*?'DD\\/MM\\/YYYY'[\\s\\S]*?'YYYY-MM-DD'/i,'legacy day-first invoice dates must be converted to ISO');
assert.match(sql,/then to_char\\([\\s\\S]*?'YYYY\\/MM\\/DD'[\\s\\S]*?'YYYY-MM-DD'/i,'legacy year-first invoice dates must be converted to ISO');
assert.match(sql,/^commit;\\s*$/mi,'no migration SQL may be appended after the transaction commit');
assert.match(sql, /if v_manual_total <> v_amount then/i, 'manual allocation must exactly equal the receipt to the paise');
assert.match(sql, /if v_remaining <> 0 then/i, 'FIFO must allocate every paise or reject the transaction');
assert.doesNotMatch(sql, /v_amount > v_total_due \+ 0\.009/i, 'no overpayment tolerance may remain in the server path');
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
assert.deepEqual(fifo([{id:'one',date:'2026-12-01',due:500}],500),[{invoiceId:'one',amount:500}],'Test B: full ₹500 collection clears the balance');
assert.deepEqual(fifo(invoices,400),[{invoiceId:'oldest',amount:300},{invoiceId:'middle',amount:100}],'Test C: ₹400 allocates oldest invoice first and partially pays the next');
const first=fifo([{id:'one',date:'2026-12-01',due:500}],200);
const remainingAfterFirst=500-first.reduce((n,x)=>n+x.amount,0);
const second=fifo([{id:'one',date:'2026-12-01',due:remainingAfterFirst}],300);
assert.equal(remainingAfterFirst-second.reduce((n,x)=>n+x.amount,0),0,'Test D: two receipts of ₹200 and ₹300 clear the same invoice');
assert.throws(()=>manual(invoices,200,[{invoice_id:'oldest',amount:350}]),/cannot exceed invoice due/,'Manual allocation cannot overpay an invoice');
assert.throws(()=>manual(invoices,200,[{invoice_id:'oldest',amount:100}]),/must equal the receipt/,'Manual allocation must equal the received amount');
assert.deepEqual(manual(invoices,200,[{invoice_id:'oldest',amount:150},{invoice_id:'middle',amount:50}]),[{invoice_id:'oldest',amount:150},{invoice_id:'middle',amount:50}],'Manual allocation supports owner-directed split payments');
assert.throws(()=>fifo([{id:'one',date:'2026-12-01',due:500}],500.01),/FIFO must allocate the full receipt/,'Test E: ₹500.01 must not be accepted against ₹500.00 outstanding');
assert.throws(()=>manual([{id:'one',date:'2026-12-01',due:500}],500.01,[{invoice_id:'one',amount:500.01}]),/manual allocation cannot exceed invoice due/,'Manual allocation cannot exceed an invoice by one paise');
assert.equal(cents(100.005),10001,'currency rounding uses the nearest paise before the balance check');

console.log('PASS: customer outstanding profile, FIFO/manual allocation rules, idempotency, owner-only atomic cloud persistence, reversal audit, cross-platform canonical sync and void-safe reports.');
console.log('PASS: exact-paise payment caps and FIFO completion reject over-allocation, including a one-paise excess.');
console.log('NOTE: these are source-level regression tests. Live Supabase migration, real-device payment acceptance and APK/EXE installation tests remain separate release gates.');
