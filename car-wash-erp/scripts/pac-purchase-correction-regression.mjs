import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const cloudSync = await readFile(new URL('../src/cloud-sync.js', import.meta.url), 'utf8');
const prepareAssets = await readFile(new URL('./prepare-assets.mjs', import.meta.url), 'utf8');
const electronBuilder = await readFile(new URL('../electron-builder.yml', import.meta.url), 'utf8');
const buildWorkflow = await readFile(new URL('../../.github/workflows/build-installers.yml', import.meta.url), 'utf8');

function functionSource(name) {
  const asyncMarker='  async function '+name+'(';
  const syncMarker='  function '+name+'(';
  let start=app.indexOf(asyncMarker);
  if(start<0)start=app.indexOf(syncMarker);
  assert.ok(start>=0,'source function exists: '+name);
  const candidates=[app.indexOf('\n  function ',start+10),app.indexOf('\n  async function ',start+10)].filter(x=>x>start);
  const end=candidates.length?Math.min(...candidates):app.length;
  return app.slice(start,end);
}
const source = [
  functionSource('roundStockQuantity'),
  functionSource('stockQuantityText'),
  functionSource('reconcileStockLedger'),
  functionSource('recordStockMovement'),
  functionSource('commitPurchaseMutation'),
  functionSource('purchaseUnitFactor'),
  functionSource('purchaseBaseQuantity'),
  functionSource('purchaseValueAmount'),
  functionSource('purchaseUnitLabel'),
  functionSource('recordStockCorrectionMovement'),
  functionSource('canPermanentlyDeletePurchase'),
  functionSource('deletePurchasePermanently'),
  functionSource('cancelPurchase'),
  functionSource('savePurchaseEdit'),
  functionSource('purchaseStockImpactPreview'),
  functionSource('purchasePaidPaise'),
  functionSource('purchaseDuePaise'),
  functionSource('addPurchasePaymentRecord'),
  functionSource('applyPurchasePaymentCorrection')
].join('\n');

function harness(db) {
  const notices = [];
  let sequence = 0;
  const scope = {
    db, notices, failSave: false, failCloudSync: false, cancelledPendingPush: false, STOCK_QUANTITY_SCALE: 1000000,
    structuredClone: value => JSON.parse(JSON.stringify(value)),
    window: { WashDeskCloud: { getWorkspace: () => ({role:'owner'}), syncNow: async () => !scope.failCloudSync, cancelPendingPush: () => { scope.cancelledPendingPush = true; return true; } } },
    navigator: { onLine: true },
    prompt: () => 'Regression correction reason',
    notify: message => notices.push(String(message)),
    id: () => 'test-correction-' + (++sequence),
    INR: value => '₹' + Number(value || 0).toFixed(2),
    today: () => '2026-12-30',
    snapshotDatabase: () => JSON.parse(JSON.stringify(scope.db)),
    restoreDatabase: snapshot => { scope.db = snapshot; },
    save: () => !scope.failSave,
    render: () => {},
    closeModal: () => {},
    purchasePaidAmount(p) {
      if (!Array.isArray(p?.paymentHistory)) return null;
      const opening = Math.max(0, Number(p.legacyOpeningPaidAmount) || 0);
      const receipts = p.paymentHistory.filter(x => x && x.status !== 'reversed')
        .reduce((sum, x) => sum + Math.max(0, Number(x.amount) || 0), 0);
      return Math.round((opening + receipts + Number.EPSILON) * 100) / 100;
    },
    purchaseDueAmount(p) {
      const paid = scope.purchasePaidAmount(p);
      return paid === null ? null : Math.max(0, Math.round((Number(p.total || 0) - paid + Number.EPSILON) * 100) / 100);
    },
    purchasePaidPaise(p) { const value = scope.purchasePaidAmount(p); return value === null ? null : Math.round(value * 100); },
    isVersion2Purchase(p) { return Number(p?.purchaseSchemaVersion) === 2; },
    requireOnlineWorkspaceOwner() { return true; },
  };
  const functions = new Function('scope', 'with(scope) {\n' + source +
    '\nreturn { roundStockQuantity, stockQuantityText, reconcileStockLedger, recordStockMovement, commitPurchaseMutation, purchaseBaseQuantity, purchaseValueAmount, recordStockCorrectionMovement, canPermanentlyDeletePurchase, deletePurchasePermanently, cancelPurchase, savePurchaseEdit, purchaseStockImpactPreview, applyPurchasePaymentCorrection };\n}')(scope);
  return { scope, functions, notices };
}
function baseDb({purchaseQty=5,unitCost=10,stockQty=5,stockCost=10,unit='litre',later=[]}={}) {
  const purchase = {id:'purchase-1',date:'2026-12-01',supplier:'Test Supplier',productId:'product-1',qty:purchaseQty,unitCost,total:purchaseQty*unitCost,paymentHistory:[],legacyOpeningPaidAmount:0};
  const product = {id:'product-1',name:'Test Item',unit,qty:stockQty,cost:stockCost};
  const stockMovements = [{id:'stock_purchase_purchase-1_product-1',productId:'product-1',delta:purchaseQty,reason:'purchase',sourceId:'purchase-1',createdAt:100},...later];
  return {business:{name:'Prime Auto Care Owner'},products:[product],purchases:[purchase],stockMovements,invoices:[],payments:[],_deletedIds:{}};
}

// P0 precision: decimal stock values are rounded to six base-unit places in the ledger and UI.
{
  const h=harness(baseDb({purchaseQty:54.14999999999978,unitCost:10,stockQty:54.14999999999978,stockCost:10}));
  assert.equal(h.functions.roundStockQuantity(54.14999999999978),54.15);
  assert.equal(h.functions.stockQuantityText(54.14999999999978),'54.15');
  const data={products:[{id:'float-product',qty:54.14999999999978}],stockMovements:[]};
  h.functions.reconcileStockLedger(data);
  assert.equal(data.products[0].qty,54.15);
  assert.equal(h.functions.recordStockMovement('product-1',0.1,'test-move','test-source','test-move-id'),true);
  assert.equal(h.scope.db.products[0].qty,54.25);
  assert.equal(h.scope.db.stockMovements.at(-1).delta,0.1);
}

// P0 unit preview: switching to a different stock item uses the new item's base-unit context.
{
  const db=baseDb({purchaseQty:5,unitCost:10,stockQty:5,stockCost:10,unit:'Litre'});
  db.products.push({id:'product-2',name:'Packet Item',unit:'Packet',qty:2,cost:10});
  const h=harness(db);
  const result=await h.functions.savePurchaseEdit('purchase-1',{date:'2026-12-02',supplier:'Corrected Supplier',productId:'product-2',qty:1,unit:'Packet',unitConversionFactor:1,unitCost:10,dueDate:'2027-01-11',paymentTerms:'40days',ref:'UNIT-SWITCH',note:'Changed item',correctionReason:'Correct product from supplier invoice'});
  assert.equal(result,true,h.notices.at(-1));
  assert.equal(h.scope.db.purchases[0].productId,'product-2');
  assert.equal(h.scope.db.purchases[0].unit,'Packet');
  assert.equal(h.scope.db.products.find(p=>p.id==='product-1').qty,0);
  assert.equal(h.scope.db.products.find(p=>p.id==='product-2').qty,3);
  assert.ok(h.scope.db.stockMovements.some(m=>m.reason==='purchase-edit-remove-old-item'&&m.delta===-5));
  assert.ok(h.scope.db.stockMovements.some(m=>m.reason==='purchase-edit-add-new-item'&&m.delta===1));
}

// P0 preview: a product switch must show two distinct stock effects, not a misleading net quantity.
{
  const db=baseDb({purchaseQty:5,unitCost:10,stockQty:5,stockCost:10,unit:'Litre'});
  db.products[0].name='Liquid Stock';
  db.products.push({id:'product-2',name:'Packet Item',unit:'Packet',qty:2,cost:10});
  const h=harness(db);
  const impact=h.functions.purchaseStockImpactPreview(h.scope.db.purchases[0],h.scope.db.products[1],1,'Packet',1);
  assert.match(impact,/remove 5 Litre base units from Liquid Stock/);
  assert.match(impact,/add 1 Packet base units to Packet Item/);
  assert.doesNotMatch(impact,/Stock change: -4/,'product switch preview must never net old and new products together');
  const same=h.functions.purchaseStockImpactPreview(h.scope.db.purchases[0],h.scope.db.products[0],4,'Litre',1);
  assert.match(same,/Stock change: -1 Litre base units/);
  const fresh=h.functions.purchaseStockImpactPreview(null,h.scope.db.products[1],3,'Packet',1);
  assert.match(fresh,/Stock addition: 3 Packet base units/);
}

// P1: edit a purchase while the original stock is still available.
{
  const db=baseDb({purchaseQty:5,unitCost:10,stockQty:5,stockCost:10});
  const h=harness(db);
  assert.equal(await h.functions.savePurchaseEdit('purchase-1',{date:'2026-12-02',supplier:'Corrected Supplier',productId:'product-1',qty:4,unit:'litre',unitConversionFactor:1,unitCost:10,dueDate:'2027-01-11',paymentTerms:'40days',ref:'CORR-1',note:'Corrected quantity',correctionReason:'Supplier invoice correction'}),true);
  assert.equal(h.scope.db.purchases[0].qty,4);
  assert.equal(h.scope.db.products[0].qty,4);
  assert.equal(h.scope.db.stockMovements.at(-1).delta,-1);
}

// P2: a later receipt remains intact when an earlier purchase is edited.
{
  const db=baseDb({purchaseQty:5,unitCost:10,stockQty:8,stockCost:10,later:[{id:'later-receipt',productId:'product-1',delta:3,createdAt:200}]});
  const h=harness(db);
  h.functions.savePurchaseEdit('purchase-1',{date:'2026-12-02',supplier:'Corrected Supplier',productId:'product-1',qty:4,unit:'litre',unitConversionFactor:1,unitCost:10,dueDate:'2027-01-11',paymentTerms:'40days',ref:'CORR-2',note:'Corrected quantity',correctionReason:'Supplier invoice correction'});
  assert.equal(h.scope.db.products[0].qty,7);
  assert.ok(h.scope.db.stockMovements.some(m=>m.id==='later-receipt'));
  assert.equal(h.scope.db.stockMovements.at(-1).delta,-1);
}

// P3/P5: a later consumption does not block a safe cancellation when enough stock remains.
{
  const db=baseDb({purchaseQty:5,unitCost:10,stockQty:7,stockCost:10,later:[
    {id:'opening-stock',productId:'product-1',delta:3,createdAt:90},
    {id:'later-consumption',productId:'product-1',delta:-1,createdAt:200}
  ]});
  const h=harness(db);await h.functions.cancelPurchase('purchase-1');
  assert.ok(h.scope.db.purchases[0].cancelledAt);
  assert.equal(h.scope.db.products[0].qty,2);
  assert.equal(h.scope.db.products[0].cost,10);
  assert.ok(h.scope.db.stockMovements.some(m=>m.id==='later-consumption'));
  assert.equal(h.scope.db.stockMovements.at(-1).delta,-5);
}

// P4/P6: insufficient stock blocks cancellation with the exact shortfall and no movement.
{
  const db=baseDb({purchaseQty:5,unitCost:10,stockQty:4,stockCost:10,later:[{id:'later-consumption',productId:'product-1',delta:-1,createdAt:200}]});
  const h=harness(db);h.functions.cancelPurchase('purchase-1');
  assert.equal(h.scope.db.purchases[0].cancelledAt,undefined);
  assert.match(h.notices.at(-1),/shortfall: 1/);
  assert.equal(h.scope.db.stockMovements.length,2);
}

// P2/P3: later consumption is reconciled by an append-only quantity and value movement.
{
  const db=baseDb({purchaseQty:10,unitCost:20,stockQty:8,stockCost:20,later:[{id:'later-consumption',productId:'product-1',delta:-2,createdAt:200}]});
  const h=harness(db);
  h.functions.savePurchaseEdit('purchase-1',{date:'2026-12-02',supplier:'Corrected Supplier',productId:'product-1',qty:8,unit:'litre',unitConversionFactor:1,unitCost:20,dueDate:'2027-01-11',paymentTerms:'40days',ref:'CORR-3',note:'Corrected quantity',correctionReason:'Supplier invoice correction'});
  assert.equal(h.scope.db.products[0].qty,6);
  assert.equal(h.scope.db.stockMovements.at(-1).delta,-2);
  assert.equal(h.scope.db.stockMovements.at(-1).valueDelta,-40);
  assert.equal(h.scope.db.purchases[0].note,'Corrected quantity');
}

// P1/P2: cost-only correction updates inventory value without changing quantity.
{
  const db=baseDb({purchaseQty:5,unitCost:20,stockQty:8,stockCost:25,later:[{id:'later-receipt',productId:'product-1',delta:3,createdAt:200}]});
  const h=harness(db);
  h.functions.savePurchaseEdit('purchase-1',{date:'2026-12-02',supplier:'Test Supplier',productId:'product-1',qty:5,unit:'litre',unitConversionFactor:1,unitCost:22,dueDate:'2026-12-02',paymentTerms:'immediate',ref:'',note:'Cost corrected',correctionReason:'Supplier credit note'});
  assert.equal(h.scope.db.purchases[0].total,110);
  assert.equal(h.scope.db.products[0].qty,8);
  assert.equal(h.scope.db.products[0].cost,26.25);
  assert.equal(h.scope.db.stockMovements.at(-1).delta,0);
  assert.equal(h.scope.db.stockMovements.at(-1).valueDelta,10);
}

// P7: physical deletion is limited to unused, unpaid purchases and leaves a tombstone/audit.
{
  const db=baseDb({purchaseQty:3,unitCost:10,stockQty:3,stockCost:10});
  const h=harness(db);
  assert.equal(h.functions.canPermanentlyDeletePurchase(h.scope.db.purchases[0]),true);
  await h.functions.deletePurchasePermanently('purchase-1');
  assert.equal(h.scope.db.purchases.length,0);
  assert.equal(h.scope.db.products[0].qty,0);
  assert.ok(h.scope.db._deletedIds['purchase-1']);
  assert.equal(h.scope.db.purchaseDeletionAudit.length,1);
  assert.equal(h.scope.db.stockMovements.at(-1).delta,-3);
}
{
  const db=baseDb({purchaseQty:3,unitCost:10,stockQty:4,stockCost:10,later:[{id:'later-consumption',productId:'product-1',delta:1,createdAt:200}]});
  const h=harness(db);
  assert.equal(h.functions.canPermanentlyDeletePurchase(h.scope.db.purchases[0]),false);
  h.functions.deletePurchasePermanently('purchase-1');
  assert.equal(h.scope.db.purchases.length,1);
  assert.equal(h.scope.db.products[0].qty,4);
}

// P8: a unit conversion uses an explicit factor and preserves purchase value.
{
  const db=baseDb({purchaseQty:5,unitCost:10,stockQty:5,stockCost:10,unit:'kg'});
  const h=harness(db);
  h.functions.savePurchaseEdit('purchase-1',{date:'2026-12-02',supplier:'Test Supplier',productId:'product-1',qty:500,unit:'g',unitConversionFactor:0.001,unitCost:0.02,dueDate:'2026-12-02',paymentTerms:'immediate',ref:'UNIT-1',note:'Converted grams to kg',correctionReason:'Supplier invoice unit correction'});
  assert.equal(h.scope.db.purchases[0].unit,'g');
  assert.equal(h.scope.db.purchases[0].unitConversionFactor,0.001);
  assert.equal(h.scope.db.purchases[0].baseQty,0.5);
  assert.equal(h.scope.db.purchases[0].total,10);
  assert.equal(h.scope.db.products[0].qty,0.5);
  assert.equal(h.scope.db.products[0].cost,20);
  assert.equal(h.scope.db.stockMovements.at(-1).delta,-4.5);
  assert.equal(h.scope.db.stockMovements.at(-1).valueDelta,-40);
}

// P8: changing only a unit label, without a changed conversion factor, is rejected.
{
  const db=baseDb({purchaseQty:5,unitCost:10,stockQty:5,stockCost:10,unit:'kg'});
  const h=harness(db);
  h.functions.savePurchaseEdit('purchase-1',{date:'2026-12-02',supplier:'Test Supplier',productId:'product-1',qty:5,unit:'g',unitConversionFactor:1,unitCost:10,dueDate:'2026-12-02',paymentTerms:'immediate',ref:'',note:'',correctionReason:'Unit label only'});
  assert.equal(h.scope.db.purchases[0].unit,undefined);
  assert.match(h.notices.at(-1),/unit label alone is not a conversion/);
}

// P9: supplier payment correction reverses the original and creates one linked replacement.
{
  const db=baseDb({purchaseQty:5,unitCost:10,stockQty:5,stockCost:10});
  db.purchases[0].paymentHistory=[{id:'supplier-payment-1',date:'2026-12-01',amount:20,method:'Cash',reference:'WRONG-REF',note:'Original',status:'posted',createdAt:100}];
  const h=harness(db);
  const result=await h.functions.applyPurchasePaymentCorrection('purchase-1','supplier-payment-1',{amount:25,date:'2026-12-02',method:'Bank Transfer',reference:'RIGHT-REF',note:'Corrected transaction',reason:'Wrong payment method and reference'});
  assert.equal(result.ok,true,result.error);
  const original=h.scope.db.purchases[0].paymentHistory.find(x=>x.id==='supplier-payment-1');
  const replacement=h.scope.db.purchases[0].paymentHistory.find(x=>x.correctionOfPaymentId==='supplier-payment-1');
  assert.equal(original.status,'reversed');
  assert.equal(original.amount,20);
  assert.equal(replacement.amount,25);
  assert.equal(replacement.method,'Bank Transfer');
  assert.equal(replacement.reference,'RIGHT-REF');
  assert.equal(replacement.correctionGroupId,'purchase-payment-correction-supplier-payment-1');
  assert.equal(h.scope.purchasePaidAmount(h.scope.db.purchases[0]),25);
  assert.equal(h.scope.purchaseDueAmount(h.scope.db.purchases[0]),25);
  assert.equal(h.scope.db.purchases[0].paymentCorrectionHistory.length,1);
  const duplicate=await h.functions.applyPurchasePaymentCorrection('purchase-1','supplier-payment-1',{amount:25,date:'2026-12-02',method:'Bank Transfer',reason:'Duplicate'});
  assert.equal(duplicate.ok,false);
  assert.equal(h.scope.db.purchases[0].paymentHistory.length,2);
}

// P10: a failed local save rolls the purchase, stock and movement history back together.
{
  const db=baseDb({purchaseQty:5,unitCost:10,stockQty:5,stockCost:10});
  const h=harness(db),before=JSON.stringify(db);
  h.scope.failSave=true;
  const result=await h.functions.savePurchaseEdit('purchase-1',{date:'2026-12-02',supplier:'Changed',productId:'product-1',qty:4,unit:'litre',unitConversionFactor:1,unitCost:10,dueDate:'2027-01-11',paymentTerms:'40days',ref:'FAIL-1',note:'Must roll back',correctionReason:'Failure injection'});
  assert.equal(result,false);
  assert.equal(JSON.stringify(h.scope.db),before);
}

// P10: a cloud sync failure cancels the queued retry and restores the entire local correction.
{
  const db=baseDb({purchaseQty:5,unitCost:10,stockQty:5,stockCost:10});
  const h=harness(db),before=JSON.stringify(db);
  h.scope.failCloudSync=true;
  const result=await h.functions.savePurchaseEdit('purchase-1',{date:'2026-12-02',supplier:'Changed',productId:'product-1',qty:4,unit:'litre',unitConversionFactor:1,unitCost:10,dueDate:'2027-01-11',paymentTerms:'40days',ref:'FAIL-CLOUD',note:'Must roll back',correctionReason:'Cloud failure injection'});
  assert.equal(result,false);
  assert.equal(JSON.stringify(h.scope.db),before);
  assert.equal(h.scope.cancelledPendingPush,true);
}

// P11: the Owner snapshot sync path carries the complete merged payload; a second physical device remains Owner UAT.
assert.match(cloudSync,/washdesk_merge_sync/,'cloud sync uses the Owner-only atomic snapshot merge RPC');
assert.match(cloudSync,/p_payload:\s*body/,'purchase and stock corrections are sent in the shared snapshot');
assert.match(cloudSync,/function cancelPendingPush\(\)/,'failed purchase sync can cancel the queued retry');
assert.match(cloudSync,/async function syncNow/,'Owner device sync path is available');
assert.match(app,/String\(next\.productId\)===String\(purchase\.productId\)&&oldUnit/,'unit-label-only correction guard compares conversion factors only within the same inventory product');
assert.match(app,/purchaseStockImpactPreview\(editing\?existing:null,product,qty,unit,factor\)/,'purchase preview reports correct base-unit impacts by inventory item');
assert.match(app,/Stock transfer: remove/,'purchase preview shows separate old-item removal and new-item addition');
const supplierPaymentForm=functionSource('openPurchasePaymentForm');
assert.match(supplierPaymentForm,/addEventListener\('submit',async e/,'supplier record/verify form awaits its commit');
assert.match(supplierPaymentForm,/await commitPurchaseMutation\(before,legacy\?'Legacy purchase payment verification':'Supplier payment record'\)/,'supplier payment and legacy verification are committed through the canonical Owner sync path');
assert.doesNotMatch(supplierPaymentForm,/if\(!save\(\)\)/,'supplier payment form cannot report success after local-only storage');


// P12: Android and Windows installers package the same application HTML and marketing bundle.
assert.match(prepareAssets,/marketing-crm\.js/,'shared source bundle build includes AI CRM');
assert.match(electronBuilder,/index\.html/,'Windows package includes the shared application HTML');
assert.match(electronBuilder,/marketing-crm\.bundle\.js/,'Windows package includes the shared AI CRM bundle');
assert.match(buildWorkflow,/cp index\.html/,'Android package copies the same application HTML');
assert.match(buildWorkflow,/npm run dist:win/,'Windows package is built from the same application source');

console.log('PASS: purchase acceptance P1–P12 source/logic checks. Physical second-Owner-device sync and Android/Windows installation remain Owner UAT.');
