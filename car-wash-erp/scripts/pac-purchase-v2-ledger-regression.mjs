import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  buildPurchaseV2Parent,
  buildPurchaseStockMovementPlan,
  buildSupplierPaymentReportRows,
  sumSupplierPaymentReportRows,
  isVersion2Purchase,
} from '../src/purchase-model.mjs';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const uiux = await readFile(new URL('../pac-app-uiux.css', import.meta.url), 'utf8');
const packageJson = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const reportExport = await readFile(new URL('../src/report-export.js', import.meta.url), 'utf8');
function sourceOf(name) {
  let start = html.indexOf('  async function ' + name + '(');
  if (start < 0) start = html.indexOf('  function ' + name + '(');
  assert.ok(start >= 0, `missing source function ${name}`);
  const ends = [html.indexOf('\n  function ', start + 10), html.indexOf('\n  async function ', start + 10)].filter(x => x > start);
  return html.slice(start, ends.length ? Math.min(...ends) : html.length);
}

const sourceNames = [
  'roundStockQuantity', 'commitPurchaseMutation', 'purchasePaidPaise', 'purchasePaidAmount',
  'purchaseDuePaise', 'purchaseDueAmount', 'addPurchasePaymentRecord', 'applyPurchasePaymentCorrection',
  'reversePurchasePayment', 'openPurchasePaymentForm', 'recordStockCorrectionMovement', 'purchaseV2ReferenceRows',
  'purchaseV2StockLedgerState', 'applyPurchaseV2StockReplacement', 'savePurchaseV2Edit',
  'canPermanentlyDeletePurchase', 'deletePurchasePermanently', 'cancelPurchase',
  'requireOnlineWorkspaceOwner',
];
const sources = Object.fromEntries(sourceNames.map(name => [name, sourceOf(name)]));

const purchasePageSource = html.slice(html.indexOf('  function purchases(){'), html.indexOf('\n  function expenseIsVoided', html.indexOf('  function purchases(){')));
assert.ok(purchasePageSource.includes('purchase-mobile-list'), 'purchase page supplies a stacked mobile card list');
assert.ok(purchasePageSource.includes('purchase-desktop-table'), 'purchase page retains the desktop data table');
for (const control of ['purchase-search','purchase-date-filter','purchase-supplier-filter','purchase-status-filter']) {
  assert.ok(purchasePageSource.includes('id="'+control+'"'), control+' is present and usable');
}
for (const action of ['data-edit-purchase','data-delete-purchase','data-purchase-history','data-purchase-payment']) {
  assert.ok(purchasePageSource.includes(action), action+' remains available in the purchase list');
}
assert.ok(purchasePageSource.includes('data-purchase-record') && html.includes('function applyPurchaseListFilters()'),
  'search/date/supplier/status filters apply to both desktop rows and mobile cards');
assert.ok(uiux.includes('.purchase-desktop-table{display:none!important}') && uiux.includes('.purchase-mobile-list{display:grid;gap:10px;min-width:0}'),
  'mobile breakpoint hides the wide table and displays the readable card layout');

function makePurchase(id = 'po-ledger-1', products = null) {
  const items = products || [
    { id: 'p1', name: 'Shampoo', unit: 'Piece', qty: 7, cost: 10, stockOpeningQty: 5, stockTracked: true },
    { id: 'p2', name: 'Microfiber', unit: 'Piece', qty: 3, cost: 4, stockOpeningQty: 2, stockTracked: true },
    { id: 'p3', name: 'Service', unit: 'Visit', qty: 0, cost: 0, stockOpeningQty: 0, stockTracked: false },
  ];
  return buildPurchaseV2Parent({
    id, date: '2027-01-01', supplier: 'Synthetic Supplier', ref: 'SUP-001',
    paymentTerms: 'immediate', dueDate: '2027-01-01', createdAt: 100, updatedAt: 100,
    legacyOpeningPaidAmount: 0, paymentHistory: [], lines: [
      { id: 'line-1', productId: 'p1', qty: 2, unit: 'Piece', unitConversionFactor: 1, unitCost: 10 },
      { id: 'line-2', productId: 'p2', qty: 1, unit: 'Piece', unitConversionFactor: 1, unitCost: 4 },
    ],
  }, items);
}

function editableLine(line, overrides = {}) { return { id: line.id, productId: line.productId, qty: line.qty, unit: line.unit, unitConversionFactor: line.unitConversionFactor, unitCost: line.unitCost, ...overrides }; }

function initialDatabase(purchase) {
  const products = [
    { id: 'p1', name: 'Shampoo', unit: 'Piece', qty: 7, cost: 10, stockOpeningQty: 5, stockTracked: true },
    { id: 'p2', name: 'Microfiber', unit: 'Piece', qty: 3, cost: 4, stockOpeningQty: 2, stockTracked: true },
    { id: 'p3', name: 'New item', unit: 'Piece', qty: 0, cost: 0, stockOpeningQty: 0, stockTracked: true },
    { id: 'svc', name: 'Service', unit: 'Visit', qty: 0, cost: 0, stockOpeningQty: 0, stockTracked: false },
  ];
  const movements = buildPurchaseStockMovementPlan(purchase, products).map((m, index) => ({ ...m, createdAt: 100 + index, updatedAt: 100 + index }));
  return { business: { name: 'PAC Test Owner' }, products, purchases: [purchase], stockMovements: movements, invoices: [], expenses: [], jobs: [], bookings: [], stockAdjustments: [], stockTransfers: [], purchasePaymentAllocations: [], cashEntries: [], payments: [], serviceHistory: [], _deletedIds: {} };
}

function createHarness({ purchase, role = 'owner', online = true, cloudAck = true, localSave = true, db = null, promptResult = 'Verified synthetic test reason' } = {}) {
  const notices = [];
  const scope = {
    db: db || initialDatabase(purchase),
    navigator: { onLine: online },
    window: {
      PrimeAutoCarePurchaseModel: awaitlessModel,
      WashDeskCloud: {
        getWorkspace: () => ({ workspace_id: 'workspace-test', role }),
        syncNow: async () => cloudAck,
        cancelPendingPush() {},
        schedulePush() {},
      },
    },
    INR: amount => '₹' + Number(amount || 0).toFixed(2),
    today: () => '2027-01-01',
    id: () => 'stable-id-test',
    prompt: () => promptResult,
    notify: message => notices.push(String(message)),
    render() {},
    showPurchasePaymentHistory() {},
    snapshotDatabase: () => JSON.stringify(scope.db),
    restoreDatabase: snapshot => { scope.db = JSON.parse(snapshot); },
    save: () => localSave,
  };
  const combined = 'const STOCK_QUANTITY_SCALE=1000000;\n' + sourceNames.map(name => sources[name]).join('\n') + '\nfunction isVersion2Purchase(p){return Number(p?.purchaseSchemaVersion)===2;}';
  const funcs = new Function('scope', 'with(scope){' + combined + ';return {' + sourceNames.join(',') + '};}')(scope);
  return { scope, funcs, notices };
}
const awaitlessModel = {
  moneyToPaise: value => {
    const number = Number(value);
    if (!Number.isFinite(number) || number < 0) throw new Error('Invalid amount');
    return Math.round((number + Number.EPSILON) * 100);
  },
  buildPurchaseStockMovementPlan,
  readPurchaseLines: (purchase, products) => {
    // Use the actual module implementation through a separately imported helper below.
    return readPurchaseLinesActual(purchase, products);
  },
};
// Importing the complete reader is deliberate: the handler harness executes the production stock logic.
import { readPurchaseLines as readPurchaseLinesActual } from '../src/purchase-model.mjs';

// Supplier payment workflow: partial receipt, stable retry, overpayment rejection, linked correction and independent reversal.
{
  const purchase = makePurchase('po-payment-1');
  const h = createHarness({ purchase, db: { ...initialDatabase(purchase), products: initialDatabase(purchase).products.map(p => ({ ...p, stockTracked: false })) } });
  const p = h.scope.db.purchases[0];
  const first = h.funcs.addPurchasePaymentRecord(p, { id: 'pay-1', amount: '5.50', date: '2027-01-01', method: 'Cash', reference: 'CASH-001', note: 'partial', createdAt: 500 });
  assert.equal(first.amountPaise, 550);
  assert.equal(h.funcs.purchasePaidPaise(p), 550);
  assert.equal(h.funcs.purchaseDuePaise(p), 1850);
  const retry = h.funcs.addPurchasePaymentRecord(p, { id: 'pay-1', amount: '5.50', date: '2027-01-01', method: 'Cash', reference: 'CASH-001', note: 'partial', createdAt: 500 });
  assert.equal(retry, first);
  assert.equal(p.paymentHistory.length, 1, 'same payment ID retry does not duplicate the receipt');
  assert.throws(() => h.funcs.addPurchasePaymentRecord(p, { id: 'pay-over', amount: '18.51', date: '2027-01-01', method: 'Cash' }), /cannot exceed/);
  assert.throws(() => h.funcs.addPurchasePaymentRecord(p, { id: 'pay-1', amount: '4.00', date: '2027-01-01', method: 'Cash' }), /different details/);
  const correction = await h.funcs.applyPurchasePaymentCorrection('po-payment-1', 'pay-1', { amount: '6.25', date: '2027-01-01', method: 'Online / UPI', reference: 'UPI-002', note: 'corrected', reason: 'Wrong amount entered' });
  assert.equal(correction.ok, true);
  assert.equal(correction.paidAfter, 6.25);
  assert.equal(h.scope.db.purchases[0].paymentHistory.length, 3, 'original + reversal + replacement are retained');
  assert.equal(h.scope.db.purchases[0].paymentHistory.find(x => x.id === 'pay-1').status, 'reversed');
  assert.equal(h.scope.db.purchases[0].paymentHistory.find(x => x.id === correction.replacementId).correctionOfPaymentId, 'pay-1');
  const correctionRetry = await h.funcs.applyPurchasePaymentCorrection('po-payment-1', 'pay-1', { amount: '6.25', date: '2027-01-01', method: 'Online / UPI', reference: 'UPI-002', note: 'corrected', reason: 'Wrong amount entered' });
  assert.equal(correctionRetry.ok, true);
  assert.equal(h.scope.db.purchases[0].paymentHistory.length, 3, 'same linked correction retry is idempotent');
  h.funcs.addPurchasePaymentRecord(h.scope.db.purchases[0], { id: 'pay-2', amount: '1.00', date: '2027-01-01', method: 'Cash', reference: 'CASH-002', note: 'second receipt' });
  await h.funcs.reversePurchasePayment('po-payment-1', 'pay-2');
  assert.equal(h.scope.db.purchases[0].paymentHistory.find(x => x.id === 'pay-2').status, 'reversed');
  assert.equal(h.scope.db.purchases[0].paymentHistory.filter(x => x.entryType === 'reversal').length, 2);
}

// A failed payment reversal restores the original posted transaction; the reversal is never partially saved.
{
  const purchase = makePurchase('po-payment-reverse-rollback');
  const base = initialDatabase(purchase); base.products.forEach(p => { p.stockTracked = false; });
  const h = createHarness({ purchase, db: base, cloudAck: false });
  h.funcs.addPurchasePaymentRecord(h.scope.db.purchases[0], { id: 'pay-reverse-rollback', amount: '2.00', date: '2027-01-01', method: 'Cash', reference: 'R-1' });
  await h.funcs.reversePurchasePayment('po-payment-reverse-rollback', 'pay-reverse-rollback');
  assert.equal(h.scope.db.purchases[0].paymentHistory[0].status, 'posted');
  assert.equal(h.scope.db.purchases[0].paymentHistory.length, 1, 'unconfirmed reversal rolls back');
}
{
  const purchase = makePurchase('po-payment-reverse-idempotent');
  const base = initialDatabase(purchase); base.products.forEach(p => { p.stockTracked = false; });
  const h = createHarness({ purchase, db: base });
  h.funcs.addPurchasePaymentRecord(h.scope.db.purchases[0], { id: 'pay-reverse-once', amount: '2.00', date: '2027-01-01', method: 'Cash' });
  await h.funcs.reversePurchasePayment('po-payment-reverse-idempotent', 'pay-reverse-once');
  await h.funcs.reversePurchasePayment('po-payment-reverse-idempotent', 'pay-reverse-once');
  assert.equal(h.scope.db.purchases[0].paymentHistory.filter(x => x.entryType === 'reversal').length, 1);
}

// Cloud acknowledgement failure restores supplier payment history and balance.
{
  const purchase = makePurchase('po-payment-rollback');
  const base = initialDatabase(purchase); base.products.forEach(p => { p.stockTracked = false; });
  const h = createHarness({ purchase, db: base, cloudAck: false });
  h.funcs.addPurchasePaymentRecord(h.scope.db.purchases[0], { id: 'pay-rollback', amount: '1.00', date: '2027-01-01', method: 'Cash', reference: 'ROLLBACK', note: 'before correction' });
  const result = await h.funcs.applyPurchasePaymentCorrection('po-payment-rollback', 'pay-rollback', { amount: '1.25', date: '2027-01-01', method: 'Cash', reference: 'ROLLBACK-2', note: 'corrected', reason: 'Rollback test' });
  assert.equal(result.ok, false);
  assert.equal(h.scope.db.purchases[0].paymentHistory.length, 1, 'unconfirmed cloud correction restores only the original payment');
  assert.equal(h.scope.db.purchases[0].paymentHistory[0].status, 'posted');
}

// V2 stock edit: original movement evidence, per-line compensation, weighted average and repeat-edit anchors.
{
  const purchase = makePurchase('po-edit-1');
  const h = createHarness({ purchase });
  assert.equal(h.funcs.purchaseV2StockLedgerState(h.scope.db.purchases[0]).ok, true);
  const current = h.scope.db.purchases[0];
  const next = buildPurchaseV2Parent({ ...current, updatedAt: 200, lines: [
    editableLine(current.lines[0], { qty: 3 }),
    editableLine(current.lines[1]),
  ] }, h.scope.db.products);
  assert.equal(await h.funcs.savePurchaseV2Edit(current.id, next, 'Corrected received quantity'), true);
  assert.equal(h.scope.db.purchases[0].lines[0].qty, 3);
  assert.equal(h.scope.db.products.find(x => x.id === 'p1').qty, 8);
  assert.equal(h.scope.db.products.find(x => x.id === 'p1').cost, 10);
  assert.ok(h.scope.db.purchases[0].stockMovementAnchors.some(x => x.lineId === 'line-1'));
  const afterFirst = h.scope.db.purchases[0];
  const nextAgain = buildPurchaseV2Parent({ ...afterFirst, updatedAt: 300, lines: [
    editableLine(afterFirst.lines[0], { qty: 4 }),
    editableLine(afterFirst.lines[1]),
  ] }, h.scope.db.products);
  assert.equal(await h.funcs.savePurchaseV2Edit(afterFirst.id, nextAgain, 'Second correction after first edit'), true, 'anchored movement allows a later edit');
  assert.equal(h.scope.db.products.find(x => x.id === 'p1').qty, 9);
  assert.equal(h.funcs.purchaseV2StockLedgerState(h.scope.db.purchases[0]).ok, true);
}

// Missing movement, later dependent movements and explicit downstream references all block unsafe edits.
{
  const purchase = makePurchase('po-edit-blocked');
  const h = createHarness({ purchase });
  h.scope.db.stockMovements = h.scope.db.stockMovements.filter(x => x.id !== 'stock_purchase_po-edit-blocked_line-1');
  const state = h.funcs.purchaseV2StockLedgerState(h.scope.db.purchases[0]);
  assert.equal(state.ok, false);
  assert.match(state.reason, /movement or correction anchor is missing/);
}
{
  const purchase = makePurchase('po-dependency-blocked');
  const h = createHarness({ purchase });
  h.scope.db.stockMovements.push({ id: 'invoice-usage-1', productId: 'p1', delta: -1, valueDelta: -10, reason: 'invoice-consumption', sourceId: 'invoice-900', createdAt: 999 });
  const state = h.funcs.purchaseV2StockLedgerState(h.scope.db.purchases[0]);
  assert.equal(state.ok, false);
  assert.match(state.reason, /Later stock movements depend on this purchase/);
}
{
  const purchase = makePurchase('po-dependency-timestamp');
  const h = createHarness({ purchase });
  // A later movement may be earlier in a merged array; timestamps remain the authoritative dependency order.
  h.scope.db.stockMovements.unshift({ id: 'later-timestamp-first-array', productId: 'p1', delta: -1, valueDelta: -10, reason: 'invoice-consumption', sourceId: 'invoice-901', createdAt: 9999 });
  const state = h.funcs.purchaseV2StockLedgerState(h.scope.db.purchases[0]);
  assert.equal(state.ok, false);
  assert.match(state.reason, /Later stock movements depend on this purchase/);
}
{
  const purchase = makePurchase('po-reference-blocked');
  const h = createHarness({ purchase });
  h.scope.db.invoices.push({ id: 'invoice-linked-1', number: 'INV-1', purchaseId: purchase.id, date: '2027-01-01' });
  assert.equal(h.funcs.purchaseV2ReferenceRows(h.scope.db.purchases[0])[0].id, 'invoice-linked-1');
  const next = buildPurchaseV2Parent({ ...purchase, updatedAt: 400, lines: purchase.lines.map(line => editableLine(line)) }, h.scope.db.products);
  assert.equal(await h.funcs.savePurchaseV2Edit(purchase.id, next, 'Attempt linked edit'), false);
  assert.match(h.notices.join(' '), /linked downstream records/);
}

// Cancel requires no payments, no downstream references and a reconciled ledger; it preserves original rows and appends compensations.
{
  const purchase = makePurchase('po-cancel-1');
  const h = createHarness({ purchase });
  await h.funcs.cancelPurchase(purchase.id);
  assert.ok(h.scope.db.purchases[0].cancelledAt);
  assert.equal(h.scope.db.products.find(x => x.id === 'p1').qty, 5);
  assert.equal(h.scope.db.products.find(x => x.id === 'p2').qty, 2);
  assert.ok(h.scope.db.purchases[0].cancellationHistory[0].movementIds.length > 0);
  assert.ok(h.scope.db.stockMovements.length > 2, 'original stock rows remain and cancellation rows are append-only');
}
{
  const purchase = makePurchase('po-cancel-linked');
  const h = createHarness({ purchase });
  h.scope.db.expenses.push({ id: 'expense-link', purchaseId: purchase.id, date: '2027-01-01' });
  await h.funcs.cancelPurchase(purchase.id);
  assert.equal(h.scope.db.purchases[0].cancelledAt, undefined);
  assert.match(h.notices.join(' '), /linked to downstream records/);
}

{
  const purchase = makePurchase('po-cancel-paid');
  const h = createHarness({ purchase });
  h.funcs.addPurchasePaymentRecord(h.scope.db.purchases[0], { id: 'active-payment', amount: '1.00', date: '2027-01-01', method: 'Cash' });
  await h.funcs.cancelPurchase(purchase.id);
  assert.equal(h.scope.db.purchases[0].cancelledAt, undefined, 'active supplier payment blocks cancellation');
  assert.match(h.notices.join(' '), /Reverse or correct all supplier payments/);
}

// Permanent deletion is limited to unused, unlinked purchases and records a tombstone + before-image audit.
{
  const purchase = makePurchase('po-delete-1');
  const h = createHarness({ purchase });
  assert.equal(h.funcs.canPermanentlyDeletePurchase(h.scope.db.purchases[0]), true);
  await h.funcs.deletePurchasePermanently(purchase.id);
  assert.equal(h.scope.db.purchases.length, 0);
  assert.ok(h.scope.db._deletedIds[purchase.id]);
  assert.equal(h.scope.db.purchaseDeletionAudit.length, 1);
  assert.equal(h.scope.db.purchaseDeletionAudit[0].before.id, purchase.id);
  assert.equal(h.scope.db.products.find(x => x.id === 'p1').qty, 5);
}
{
  const purchase = makePurchase('po-delete-paid');
  purchase.paymentHistory = [{ id: 'reversed-1', amount: 1, amountPaise: 100, status: 'reversed' }];
  const h = createHarness({ purchase });
  assert.equal(h.funcs.canPermanentlyDeletePurchase(h.scope.db.purchases[0]), false, 'even reversed payment evidence prevents hard deletion');
}
{
  const purchase = makePurchase('po-delete-linked');
  const h = createHarness({ purchase });
  h.scope.db.bookings.push({ id: 'booking-linked', sourcePurchaseId: purchase.id, date: '2027-01-01' });
  assert.equal(h.funcs.canPermanentlyDeletePurchase(h.scope.db.purchases[0]), false, 'linked booking prevents permanent deletion');
}

// Actual payment-date reports: voucher value is not misrepresented as a same-day cash purchase.
{
  const purchases = [{ id: 'po-report', supplier: 'Supplier A', ref: 'SUP-9', date: '2027-01-01', total: 1000, paymentHistory: [
    { id: 'cash-1', date: '2027-01-01', amount: 100, amountPaise: 10000, method: 'Cash', status: 'posted' },
    { id: 'online-1', date: '2027-01-02', amount: 250, amountPaise: 25000, method: 'Online / UPI', status: 'posted' },
    { id: 'reversed-1', date: '2027-01-01', amount: 50, amountPaise: 5000, method: 'Cash', status: 'reversed' },
    { id: 'reversal-event', entryType: 'reversal', date: '2027-01-01', amount: 0, reversedAmount: 100, amountPaise: 0, method: 'Cash', status: 'reversed' },
  ] }];
  const jan1 = buildSupplierPaymentReportRows(purchases, '2027-01-01');
  const jan2 = buildSupplierPaymentReportRows(purchases, '2027-01-02');
  assert.equal(jan1.length, 1);
  assert.equal(sumSupplierPaymentReportRows(jan1, true), 100);
  assert.equal(sumSupplierPaymentReportRows(jan1, false), 0);
  assert.equal(jan2.length, 1);
  assert.equal(sumSupplierPaymentReportRows(jan2, false), 250);
  assert.equal(sumSupplierPaymentReportRows(jan2, true), 0);
}

// Permission regression: non-Owner and offline attempts cannot alter any v2 payment or voucher.
{
  const purchase = makePurchase('po-owner-gate');
  purchase.paymentHistory = [{ id: 'gate-pay-1', amount: 3, date: '2027-01-01', method: 'Cash', createdAt: 200 }];
  const h = createHarness({ purchase, role: 'member' });
  const before = JSON.stringify(h.scope.db);
  const correction = await h.funcs.applyPurchasePaymentCorrection(purchase.id, 'gate-pay-1', { amount: '2.00', date: '2027-01-01', method: 'Cash', reason: 'Member gate test' });
  assert.equal(correction.ok, false);
  await h.funcs.reversePurchasePayment(purchase.id, 'gate-pay-1');
  await h.funcs.cancelPurchase(purchase.id);
  await h.funcs.deletePurchasePermanently(purchase.id);
  assert.equal(JSON.stringify(h.scope.db), before, 'member actions leave the entire purchase/payment/stock state unchanged');
  assert.ok(h.notices.some(message => /Workspace Owner/.test(message)), 'Owner-only refusal is visible');
}
{
  const purchase = makePurchase('po-offline-gate');
  purchase.paymentHistory = [{ id: 'offline-pay-1', amount: 3, date: '2027-01-01', method: 'Cash', createdAt: 200 }];
  const h = createHarness({ purchase, role: 'owner', online: false });
  const before = JSON.stringify(h.scope.db);
  const correction = await h.funcs.applyPurchasePaymentCorrection(purchase.id, 'offline-pay-1', { amount: '2.00', date: '2027-01-01', method: 'Cash', reason: 'Offline gate test' });
  assert.equal(correction.ok, false);
  await h.funcs.reversePurchasePayment(purchase.id, 'offline-pay-1');
  await h.funcs.cancelPurchase(purchase.id);
  assert.equal(JSON.stringify(h.scope.db), before, 'offline actions leave the purchase/payment/stock state unchanged');
}

// Source contracts: v2 actions use the shared Owner commit, append-only payment/stock history and the daily supplier-payments report sheet.
for (const name of ['openPurchasePaymentForm', 'applyPurchasePaymentCorrection', 'reversePurchasePayment', 'savePurchaseV2Edit', 'cancelPurchase', 'deletePurchasePermanently']) {
  const code = sourceOf(name);
  assert.match(code, /commitPurchaseMutation|addPurchasePaymentRecord/, `${name} must use the canonical purchase commit/payment function`);
}
for (const name of ['applyPurchasePaymentCorrection','reversePurchasePayment','savePurchaseV2Edit','cancelPurchase','deletePurchasePermanently']) {
  assert.match(sourceOf(name), /requireOnlineWorkspaceOwner/, `${name} must be explicitly Owner-online gated`);
}
assert.match(sourceOf('canPermanentlyDeletePurchase'), /workspace\.role!==?'owner'|workspace\.role!==['"]owner['"]/, 'v2 permanent-delete eligibility must be Owner-only');
assert.match(sourceOf('purchaseV2ReferenceRows'), /invoice\.items/, 'purchase dependencies must include invoice item rows');
assert.match(sourceOf('savePurchaseV2Edit'), /purchaseV2ReferenceRows/);
assert.match(sourceOf('cancelPurchase'), /purchaseV2ReferenceRows/);
assert.match(reportExport, /Supplier Payments/);
assert.match(html, /buildSupplierPaymentReportRows/);
assert.match(packageJson.scripts.validate, /pac-purchase-v2-ledger-regression\.mjs/);

console.log('PASS: UNIT-017 supplier payment, idempotent retry, linked correction/reversal, line-aware stock compensation, repeat-edit anchors, later-dependency and linked-record guards, cancellation, safe permanent-delete tombstone, rollback and dated supplier cash/online reporting.');
