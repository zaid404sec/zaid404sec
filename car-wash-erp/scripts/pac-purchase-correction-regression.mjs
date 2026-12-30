import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../index.html', import.meta.url), 'utf8');
function section(startMarker, endMarker) {
  const start = app.indexOf(startMarker);
  const end = app.indexOf(endMarker, start);
  assert.ok(start >= 0 && end > start, 'source section exists: ' + startMarker);
  return app.slice(start, end);
}
const source = [
  section('  function recordStockCorrectionMovement(', '  function canPermanentlyDeletePurchase('),
  section('  function canPermanentlyDeletePurchase(', '  function deletePurchasePermanently('),
  section('  function deletePurchasePermanently(', '  function cancelPurchase('),
  section('  function cancelPurchase(', '  function savePurchaseEdit('),
  section('  function savePurchaseEdit(', '  function addPurchaseForm(')
].join('\n');

function harness(db) {
  const notices = [];
  let sequence = 0;
  const scope = {
    db,
    notices,
    prompt: () => 'Regression correction reason',
    notify: message => notices.push(String(message)),
    id: () => 'test-correction-' + (++sequence),
    INR: value => '₹' + Number(value || 0).toFixed(2),
    snapshotDatabase: () => structuredClone(scope.db),
    restoreDatabase: snapshot => { scope.db = snapshot; },
    save: () => true,
    render: () => {},
    closeModal: () => {},
    purchasePaidAmount(p) {
      if (!Array.isArray(p?.paymentHistory)) return null;
      const opening = Math.max(0, Number(p.legacyOpeningPaidAmount) || 0);
      const receipts = p.paymentHistory.filter(x => x && x.status !== 'reversed')
        .reduce((sum, x) => sum + Math.max(0, Number(x.amount) || 0), 0);
      return Math.round((opening + receipts + Number.EPSILON) * 100) / 100;
    }
  };
  const functions = new Function('scope', 'with(scope) {\n' + source +
    '\nreturn { recordStockCorrectionMovement, canPermanentlyDeletePurchase, deletePurchasePermanently, cancelPurchase, savePurchaseEdit };\n}')(scope);
  return { scope, functions, notices };
}
function baseDb({purchaseQty=5,unitCost=10,stockQty=5,stockCost=10,unit='litre',later=[]}={}) {
  const purchase = {id:'purchase-1',date:'2026-12-01',supplier:'Test Supplier',productId:'product-1',qty:purchaseQty,unitCost,total:purchaseQty*unitCost,paymentHistory:[],legacyOpeningPaidAmount:0};
  const product = {id:'product-1',name:'Test Item',unit,qty:stockQty,cost:stockCost};
  const stockMovements = [{id:'stock_purchase_purchase-1_product-1',productId:'product-1',delta:purchaseQty,reason:'purchase',sourceId:'purchase-1',createdAt:100},...later];
  return {business:{name:'Prime Auto Care Owner'},products:[product],purchases:[purchase],stockMovements,invoices:[],payments:[],_deletedIds:{}};
}

{
  const db=baseDb({purchaseQty:5,unitCost:10,stockQty:8,stockCost:10,later:[{id:'later-receipt',productId:'product-1',delta:3,createdAt:200}]});
  const h=harness(db);h.functions.cancelPurchase('purchase-1');
  assert.ok(h.scope.db.purchases[0].cancelledAt,'later receipt does not automatically block a safe purchase cancellation');
  assert.equal(h.scope.db.products[0].qty,3,'cancellation applies only the original purchase quantity reversal');
  assert.equal(h.scope.db.products[0].cost,10,'cancellation preserves the mathematically reconciled average cost');
  assert.ok(h.scope.db.stockMovements.some(m=>m.id==='later-receipt'),'later stock movement remains untouched');
  assert.equal(h.scope.db.stockMovements.at(-1).delta,-5,'cancellation appends a compensating stock movement');
}

{
  const db=baseDb({purchaseQty:5,unitCost:10,stockQty:4,stockCost:10,later:[{id:'later-consumption',productId:'product-1',delta:-1,createdAt:200}]});
  const h=harness(db);h.functions.cancelPurchase('purchase-1');
  assert.equal(h.scope.db.purchases[0].cancelledAt,undefined,'insufficient stock blocks cancellation');
  assert.match(h.notices.at(-1),/shortfall: 1/,'cancellation reports the exact stock shortfall');
  assert.equal(h.scope.db.stockMovements.length,2,'blocked cancellation appends no movement');
}

{
  const db=baseDb({purchaseQty:10,unitCost:20,stockQty:8,stockCost:20,later:[{id:'later-consumption',productId:'product-1',delta:-2,createdAt:200}]});
  const h=harness(db);h.functions.savePurchaseEdit('purchase-1',{date:'2026-12-02',supplier:'Corrected Supplier',productId:'product-1',qty:8,unitCost:20,dueDate:'2027-01-11',paymentTerms:'40days',ref:'CORR-1',note:'Corrected quantity',correctionReason:'Supplier invoice correction'});
  assert.equal(h.scope.db.purchases[0].qty,8,'quantity correction is applied after later consumption when the net stock remains safe');
  assert.equal(h.scope.db.products[0].qty,6,'only the quantity difference is reversed');
  assert.equal(h.scope.db.products[0].cost,20,'weighted-average value remains reconciled');
  assert.equal(h.scope.db.stockMovements.at(-1).delta,-2,'quantity correction is append-only and delta-based');
  assert.equal(h.scope.db.stockMovements.at(-1).valueDelta,-40,'stock correction also records the value adjustment');
  assert.equal(h.scope.db.purchases[0].note,'Corrected quantity','purchase notes are preserved by edit');
}

{
  const db=baseDb({purchaseQty:5,unitCost:20,stockQty:8,stockCost:25,later:[{id:'later-receipt',productId:'product-1',delta:3,createdAt:200}]});
  const h=harness(db);h.functions.savePurchaseEdit('purchase-1',{date:'2026-12-02',supplier:'Test Supplier',productId:'product-1',qty:5,unitCost:22,dueDate:'2026-12-02',paymentTerms:'immediate',ref:'',note:'Cost corrected',correctionReason:'Supplier credit note'});
  assert.equal(h.scope.db.purchases[0].total,110,'purchase total is recalculated');
  assert.equal(h.scope.db.products[0].qty,8,'cost-only correction does not alter quantity');
  assert.equal(h.scope.db.products[0].cost,26.25,'inventory valuation is adjusted using the value delta');
  assert.equal(h.scope.db.stockMovements.at(-1).delta,0,'cost-only correction records a zero-quantity valuation event');
  assert.equal(h.scope.db.stockMovements.at(-1).valueDelta,10,'cost-only correction retains the value delta');
}

{
  const db=baseDb({purchaseQty:5,unitCost:10,stockQty:5,stockCost:10});
  db.products.push({id:'product-2',name:'Different Unit Item',unit:'piece',qty:2,cost:5});
  const h=harness(db);h.functions.savePurchaseEdit('purchase-1',{date:'2026-12-02',supplier:'Test Supplier',productId:'product-2',qty:4,unitCost:12,dueDate:'2026-12-02',paymentTerms:'immediate',ref:'',note:'',correctionReason:'Item correction'});
  assert.equal(h.scope.db.purchases[0].productId,'product-1','unit-mismatched item correction is blocked');
  assert.match(h.notices.at(-1),/different units/,'unit mismatch explains why conversion is required');
}

{
  const db=baseDb({purchaseQty:5,unitCost:10,stockQty:5,stockCost:10});
  db.products.push({id:'product-2',name:'Replacement Item',unit:'litre',qty:2,cost:5});
  const h=harness(db);h.functions.savePurchaseEdit('purchase-1',{date:'2026-12-02',supplier:'Test Supplier',productId:'product-2',qty:4,unitCost:12,dueDate:'2026-12-02',paymentTerms:'immediate',ref:'',note:'',correctionReason:'Supplier item correction'});
  assert.equal(h.scope.db.purchases[0].productId,'product-2','same-unit product correction is applied');
  assert.equal(h.scope.db.products[0].qty,0,'original item is reversed by an append-only movement');
  assert.equal(h.scope.db.products[1].qty,6,'replacement item stock is added');
  assert.equal(h.scope.db.stockMovements.at(-2).delta,-5,'original product reversal is recorded');
  assert.equal(h.scope.db.stockMovements.at(-1).delta,4,'replacement product receipt is recorded');
}

{
  const db=baseDb({purchaseQty:3,unitCost:10,stockQty:3,stockCost:10});
  const h=harness(db);
  assert.equal(h.functions.canPermanentlyDeletePurchase(h.scope.db.purchases[0]),true,'unused unpaid purchase is eligible for permanent deletion');
  h.functions.deletePurchasePermanently('purchase-1');
  assert.equal(h.scope.db.purchases.length,0,'eligible purchase is removed from active purchase records');
  assert.equal(h.scope.db.products[0].qty,0,'permanent deletion applies stock compensation');
  assert.ok(h.scope.db._deletedIds['purchase-1'],'permanent deletion creates a sync tombstone');
  assert.equal(h.scope.db.purchaseDeletionAudit.length,1,'permanent deletion retains a reasoned audit reference');
  assert.equal(h.scope.db.stockMovements.at(-1).delta,-3,'permanent deletion appends a stock reversal');
}

{
  const db=baseDb({purchaseQty:3,unitCost:10,stockQty:4,stockCost:10,later:[{id:'later-consumption',productId:'product-1',delta:1,createdAt:200}]});
  const h=harness(db);
  assert.equal(h.functions.canPermanentlyDeletePurchase(h.scope.db.purchases[0]),false,'later stock movement blocks physical deletion');
  h.functions.deletePurchasePermanently('purchase-1');
  assert.equal(h.scope.db.purchases.length,1,'blocked permanent deletion preserves the purchase');
  assert.equal(h.scope.db.products[0].qty,4,'blocked permanent deletion leaves stock unchanged');
}

console.log('PASS: purchase correction, cancellation, valuation deltas, later-stock reconciliation, unit mismatch guards, and tombstone-based permanent deletion.');
