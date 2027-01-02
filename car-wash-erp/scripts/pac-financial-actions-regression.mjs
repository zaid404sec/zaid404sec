import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const helperStart = app.indexOf('function expenseIsVoided(expense){');
const helperEnd = app.indexOf('function expenses(){', helperStart);
assert.ok(helperStart >= 0 && helperEnd > helperStart, 'actual expense active/void handlers exist');
const actualSource = app.slice(helperStart, helperEnd);

const makeHarness = ({ saveResult = true } = {}) => {
  const scope = {
    db: {
      business: { name: 'Prime Auto Care Owner' },
      expenses: [
        { id: 'expense-1', date: '2026-12-30', category: 'Electricity', expenseType: 'business', amount: 1200, paidTo: 'Utility', mode: 'Cash', note: 'Shop electricity' },
        { id: 'salary-1', date: '2026-12-30', category: 'Salary', amount: 8000, staffId: 'staff-1' },
        { id: 'advance-1', date: '2026-12-30', category: 'Staff Advance', amount: 500, staffId: 'staff-1' },
        { id: 'already-void', date: '2026-12-29', category: 'Repairs', amount: 250, voidedAt: 100, voidReason: 'Duplicate entry', voidedBy: 'Owner', status: 'voided' }
      ]
    },
    forms: {},
    notices: [],
    saveCalls: 0,
    renderCalls: 0,
    closeCalls: 0,
    expenseMonthFilter: '2026-12',
    openModal(title, markup) {
      scope.modal = { title, markup };
    },
    document: {
      getElementById(id) {
        if (!scope.forms[id]) {
          scope.forms[id] = {
            submitHandler: null,
            addEventListener(type, handler) {
              if (type === 'submit') this.submitHandler = handler;
            }
          };
        }
        return scope.forms[id];
      }
    },
    FormData: class {
      constructor(form) { this.values = form.values || {}; }
      get(key) { return this.values[key] ?? null; }
    },
    snapshotDatabase() { return structuredClone(scope.db); },
    restoreDatabase(snapshot) { scope.db = snapshot; },
    save() { scope.saveCalls += 1; return saveResult; },
    notify(message) { scope.notices.push(String(message)); },
    closeModal() { scope.closeCalls += 1; },
    render() { scope.renderCalls += 1; },
    monthKey(value) { return String(value || '').slice(0, 7); },
    INR(value) { return '₹' + Number(value || 0).toFixed(2); },
    esc(value) { return String(value ?? ''); }
  };
  const helpers = new Function('scope', 'with(scope){' + actualSource + '; return {expenseIsVoided,activeExpenses,voidExpenseForm};}')(scope);
  return { scope, helpers };
};

// A valid void uses the actual application handler, retains the source entry,
// stores actor/reason/time, and removes it from all active expense collections.
{
  const { scope, helpers } = makeHarness();
  const original = scope.db.expenses.find(row => row.id === 'expense-1');
  helpers.voidExpenseForm('expense-1');
  assert.equal(scope.modal.title, 'Void expense entry');
  assert.ok(scope.modal.markup.includes('void-expense-form'));
  const form = scope.forms['void-expense-form'];
  assert.equal(typeof form.submitHandler, 'function');
  form.submitHandler({
    preventDefault() {},
    currentTarget: { values: { reason: 'Duplicate supplier expense entry' } }
  });
  const saved = scope.db.expenses.find(row => row.id === 'expense-1');
  assert.ok(saved, 'void retains the original expense record');
  assert.equal(saved.id, original.id);
  assert.equal(saved.amount, 1200, 'original amount remains in history');
  assert.equal(saved.status, 'voided');
  assert.ok(saved.voidedAt > 0);
  assert.equal(saved.voidedBy, 'Prime Auto Care Owner');
  assert.equal(saved.voidReason, 'Duplicate supplier expense entry');
  assert.equal(saved.voidHistory.length, 1);
  assert.equal(saved.voidHistory[0].before.amount, 1200);
  assert.deepEqual(helpers.activeExpenses().map(row => row.id), ['salary-1', 'advance-1'],
    'voided entry is excluded from active expense records');
  assert.equal(scope.saveCalls, 1);
  assert.equal(scope.closeCalls, 1);
  assert.equal(scope.renderCalls, 1);
  assert.ok(scope.notices.some(message => message.includes('active cash-out totals were recalculated')));
  helpers.voidExpenseForm('expense-1');
  assert.equal(scope.saveCalls, 1, 'a second void attempt does not save twice');
}

// Missing/short reason must not mutate the ledger.
{
  const { scope, helpers } = makeHarness();
  helpers.voidExpenseForm('expense-1');
  scope.forms['void-expense-form'].submitHandler({
    preventDefault() {},
    currentTarget: { values: { reason: 'bad' } }
  });
  const expense = scope.db.expenses.find(row => row.id === 'expense-1');
  assert.equal(expense.status, undefined);
  assert.equal(expense.voidedAt, undefined);
  assert.equal(scope.saveCalls, 0);
  assert.ok(scope.notices.some(message => message.includes('at least five characters')));
}

// If save fails, the exact original state is restored.
{
  const { scope, helpers } = makeHarness({ saveResult: false });
  const before = structuredClone(scope.db.expenses);
  helpers.voidExpenseForm('expense-1');
  scope.forms['void-expense-form'].submitHandler({
    preventDefault() {},
    currentTarget: { values: { reason: 'Incorrect expense entered twice' } }
  });
  assert.deepEqual(scope.db.expenses, before);
  assert.equal(scope.closeCalls, 0);
  assert.equal(scope.renderCalls, 0);
  assert.ok(scope.notices.some(message => message.includes('original ledger entry remains active')));
}

// Salary and staff advances are intentionally handled only in Staff workflows.
{
  const { scope, helpers } = makeHarness();
  helpers.voidExpenseForm('salary-1');
  helpers.voidExpenseForm('advance-1');
  assert.equal(scope.forms['void-expense-form'], undefined);
  assert.equal(scope.saveCalls, 0);
  assert.equal(scope.notices.length, 2);
}

// Active financial totals and exports must read only non-voided expenses.
assert.match(app, /function expenseIsVoided\(expense\)/);
assert.match(app, /function activeExpenses\(\)\{return \(db\.expenses\|\|\[\]\)\.filter\(expense=>!expenseIsVoided\(expense\)\);/);
assert.match(app, /const businessExpenses=activeExpenses\(\)\.filter/);
assert.match(app, /todayExp=activeExpenses\(\)\.filter[\s\S]*monthExp=activeExpenses\(\)\.filter/);
assert.match(app, /const rows=activeExpenses\(\)\.filter\(e=>e\.category==='Salary'/);
assert.match(app, /const salaryRows=activeExpenses\(\)\.filter\(e=>e\.category==='Salary'/);
assert.match(app, /ex=activeExpenses\(\)\.filter\(e=>monthKey\(e\.date\)===m\)/);
assert.match(app, /const dayExpenses=activeExpenses\(\)\.filter\(e=>inDay\(e\.date\)\)/);
assert.match(app, /const expenses=activeExpenses\(\)\.filter\(e=>monthKey\(e\.date\)===m\)/);
assert.match(app, /expenseRows=activeExpenses\(\)\.filter\(e=>inRange\(e\.date\)\)/);
assert.match(app, /if\(b\.dataset\.deleteExpense\)\{voidExpenseForm\(b\.dataset\.deleteExpense\);return\}/);
assert.match(app, /Voided expense history/);
assert.match(app, /Voided expenses are locked as historical records/);

console.log('PASS: actual expense void handler, required reason, duplicate guard, salary/advance protection, save rollback and active-total exclusion.');
console.log('NOTE: this source harness uses controlled storage/DOM dependencies; it is not a physical Android/Windows ledger acceptance test.');


function functionSource(token) {
  const start = app.indexOf(token);
  assert.ok(start >= 0, 'actual source function found: ' + token);
  const next = [...app.slice(start + token.length).matchAll(/\n\s{2}(?:async )?function [A-Za-z_$][\w$]*\(/g)]
    .map(match => start + token.length + match.index);
  assert.ok(next.length, 'next function boundary found after ' + token);
  return app.slice(start, next[0]);
}
function executeActualFunction(source, name, scope) {
  return new Function('scope', 'with(scope){' + source + '; return ' + name + ';}')(scope);
}

// Actual invoice cancellation handler: preserve invoice/payment history, return stock,
// warn that a recorded receipt is not automatically refunded, and rollback on save failure.
function makeInvoiceScope({saveResult=true,invoiceId='inv-cancel-test',lines=[{kind:'product',refId:'prod-1',qty:2}],stock=1}={}) {
  const scope={
    db:{
      invoices:[{id:invoiceId,number:'PAC-VOID-1',grandTotal:1000,lines,cancelled:false}],
      products:[{id:'prod-1',name:'Shampoo',qty:stock}],
      payments:[{id:'pay-existing',invoiceId,amount:100,mode:'Cash',status:'posted'}]
    },
    saveResult,movements:[],notice:'',confirmText:'',closed:false,rendered:false
  };
  scope.confirm=message=>{scope.confirmText=message;return true;};
  scope.paid=()=>100;
  scope.INR=amount=>'₹'+Number(amount||0).toFixed(2);
  scope.invoiceStockUsage=()=>lines.length?{'prod-1':2}:{};
  scope.recordStockMovement=(productId,qty,kind,sourceId,movementId)=>{
    const product=scope.db.products.find(row=>row.id===productId);
    if(product)product.qty+=qty;
    scope.movements.push({productId,qty,kind,sourceId,movementId});
  };
  scope.snapshotDatabase=()=>structuredClone(scope.db);
  scope.restoreDatabase=value=>{scope.db=value;};
  scope.save=()=>scope.saveResult;
  scope.closeModal=()=>{scope.closed=true;};
  scope.render=()=>{scope.rendered=true;};
  scope.notify=message=>{scope.notice=String(message);};
  return scope;
}
{
  const scope=makeInvoiceScope();
  const cancel=executeActualFunction(functionSource('function cancelInvoice(invId){'),'cancelInvoice',scope);
  cancel('inv-cancel-test');
  assert.ok(scope.confirmText.includes('Cancelling will not issue or record a refund'));
  assert.equal(scope.db.invoices[0].cancelled,true);
  assert.equal(scope.db.invoices[0].cancelledReason,'Cancelled from invoice register');
  assert.equal(scope.db.products[0].qty,3,'invoice cancellation records stock restoration');
  assert.equal(scope.movements.length,1);
  assert.equal(scope.db.payments[0].status,'posted','cancelling an invoice does not silently refund or erase a real receipt');
  assert.ok(scope.closed&&scope.rendered);

  const failedScope=makeInvoiceScope({saveResult:false,invoiceId:'inv-fail',lines:[],stock:0});
  const cancelFailed=executeActualFunction(functionSource('function cancelInvoice(invId){'),'cancelInvoice',failedScope);
  cancelFailed('inv-fail');
  assert.equal(failedScope.db.invoices[0].cancelled,false,'failed cancellation restores original invoice state');
  assert.equal(failedScope.closed,false);
  assert.ok(failedScope.notice.includes('previous state'));
}

// Actual payment reversal handler: linked customer collections are routed to their atomic
// collection reversal workflow; ordinary receipts require a reason and create an audit event.
function makePaymentScope({linked=false,saveResult=true}={}) {
  const scope={
    db:{
      invoices:[{id:'inv-pay',number:'PAC-PAY-1',grandTotal:500}],
      payments:[{id:'pay-1',invoiceId:'inv-pay',amount:200,date:'2026-12-30',mode:'UPI',reference:'UPI-1',status:'posted',...(linked?{customerPaymentId:'collection-1'}:{})}],
      paymentEvents:[]
    },
    forms:{},saveResult,notices:[],closed:false,openedInvoice:''
  };
  scope.paymentIsVoided=p=>p?.status==='voided'||!!p?.voidedAt;
  scope.notify=message=>scope.notices.push(String(message));
  scope.openModal=(title,markup)=>{scope.modal={title,markup};};
  scope.document={getElementById(id){if(!scope.forms[id])scope.forms[id]={submitHandler:null,addEventListener(type,fn){if(type==='submit')this.submitHandler=fn;}};return scope.forms[id];}};
  scope.FormData=class{constructor(form){this.values=form.values||{};}get(key){return this.values[key]??null;}};
  scope.INR=n=>'₹'+Number(n||0).toFixed(2);scope.esc=v=>String(v??'');
  scope.snapshotDatabase=()=>structuredClone(scope.db);scope.restoreDatabase=value=>{scope.db=value;};
  scope.paymentActor=()=> 'PAC owner';scope.id=()=> 'event-1';scope.save=()=>scope.saveResult;
  scope.paymentEvents=()=>{scope.db.paymentEvents=scope.db.paymentEvents||[];return scope.db.paymentEvents;};
  scope.closeModal=()=>{scope.closed=true;};scope.openInvoice=id=>{scope.openedInvoice=id;};
  return scope;
}
{
  const scope=makePaymentScope();
  const reverse=executeActualFunction(functionSource('function deleteInvoicePayment(paymentId){'),'deleteInvoicePayment',scope);
  reverse('pay-1');
  assert.equal(scope.modal.title,'Void / reverse payment');
  scope.forms['void-invoice-payment-form'].submitHandler({preventDefault(){},currentTarget:{values:{reason:'Duplicate payment entry'}}});
  const receipt=scope.db.payments.find(p=>p.id==='pay-1');
  assert.equal(receipt.status,'voided');
  assert.equal(receipt.voidReason,'Duplicate payment entry');
  assert.equal(receipt.voidedBy,'PAC owner');
  assert.equal(scope.db.paymentEvents.length,1);
  assert.equal(scope.db.paymentEvents[0].type,'payment-void');
  assert.equal(scope.openedInvoice,'inv-pay');

  const linkedScope=makePaymentScope({linked:true});
  linkedScope.openModal=()=>{throw new Error('linked customer payment must not open ordinary receipt form');};
  const linkedReverse=executeActualFunction(functionSource('function deleteInvoicePayment(paymentId){'),'deleteInvoicePayment',linkedScope);
  linkedReverse('pay-1');
  assert.equal(linkedScope.db.payments[0].status,'posted');
  assert.ok(linkedScope.notices.some(message=>message.includes('Reverse the complete collection')));

  const failedScope=makePaymentScope({saveResult:false});
  const failedReverse=executeActualFunction(functionSource('function deleteInvoicePayment(paymentId){'),'deleteInvoicePayment',failedScope);
  failedReverse('pay-1');
  failedScope.forms['void-invoice-payment-form'].submitHandler({preventDefault(){},currentTarget:{values:{reason:'Duplicate payment row'}}});
  assert.equal(failedScope.db.payments[0].status,'posted','failed receipt reversal restores the posted payment');
  assert.equal(failedScope.db.paymentEvents.length,0);
  assert.equal(failedScope.closed,false);
}

// Actual supplier purchase cancellation checks paid history, later stock movement,
// stock availability, audit reason, valuation and atomic rollback.
function makePurchaseScope({paid=0,later=false,stock=3,saveResult=true}={}) {
  const movement={id:'stock_purchase_purchase-1_prod-1',productId:'prod-1',createdAt:100};
  const scope={
    db:{
      business:{name:'Owner'},
      purchases:[{id:'purchase-1',productId:'prod-1',qty:3,unitCost:10,cancelledAt:null}],
      products:[{id:'prod-1',qty:stock,cost:10}],
      stockMovements:later?[movement,{id:'later-move',productId:'prod-1',createdAt:200}]:[movement]
    },
    saveResult,notice:'',rendered:false,STOCK_QUANTITY_SCALE:1000000,
    // Match the production six-decimal quantity boundary used by extracted stock helpers.
    roundStockQuantity(value){const n=Number(value);return Number.isFinite(n)?Math.round((n+Number.EPSILON)*1000000)/1000000:0;},
    // cancelPurchase() uses the application's ID generator for its compensating stock movement.
    // Inject a deterministic equivalent so this extracted-function harness exercises the real path.
    id:()=> 'purchase-cancellation-reversal-1',
    isVersion2Purchase(purchase){return Number(purchase?.purchaseSchemaVersion)===2;}
  };
  scope.purchasePaidAmount=()=>paid;scope.prompt=()=>'Supplier duplicate';
  scope.notify=message=>{scope.notice=String(message);};
  scope.snapshotDatabase=()=>structuredClone(scope.db);scope.restoreDatabase=value=>{scope.db=value;};
  scope.save=()=>scope.saveResult;scope.render=()=>{scope.rendered=true;};
  // Isolate the production cloud-commit boundary while exercising the real async
  // cancellation handler. The failure branch must restore the pre-correction snapshot.
  scope.commitPurchaseMutation=async (snapshot,label)=>{
    if(!scope.save()){scope.restoreDatabase(snapshot);scope.notify(label+' could not be saved locally. Purchase, supplier balance and stock were restored.');return false;}
    return true;
  };
  // Inject the exact production unit/value helpers required by cancellation.
  scope.purchaseUnitFactor=executeActualFunction(
    functionSource('function purchaseUnitFactor(purchase){'),
    'purchaseUnitFactor',
    scope
  );
  scope.purchaseBaseQuantity=executeActualFunction(
    functionSource('function purchaseBaseQuantity(purchase){'),
    'purchaseBaseQuantity',
    scope
  );
  scope.purchaseValueAmount=executeActualFunction(
    functionSource('function purchaseValueAmount(purchase){'),
    'purchaseValueAmount',
    scope
  );
  scope.purchaseUnitLabel=executeActualFunction(
    functionSource('function purchaseUnitLabel(purchase,product){'),
    'purchaseUnitLabel',
    scope
  );
  // Inject the exact application helper so the extracted cancellation handler
  // exercises the production append-only stock/valuation correction implementation.
  scope.recordStockCorrectionMovement=executeActualFunction(
    functionSource('function recordStockCorrectionMovement('),
    'recordStockCorrectionMovement',
    scope
  );
  return scope;
}
{
  const source=functionSource('async function cancelPurchase(purchaseId){');
  const scope=makePurchaseScope();
  await executeActualFunction(source,'cancelPurchase',scope)('purchase-1');
  assert.equal(scope.notice,'Purchase cancelled with an append-only stock and valuation compensation. Later stock movements were preserved.', 'the actual handler must complete its append-only cancellation path');
  assert.ok(scope.db.purchases[0].cancelledAt>0);
  assert.equal(scope.db.purchases[0].cancellationReason,'Supplier duplicate');
  assert.equal(scope.db.products[0].qty,0);
  assert.equal(scope.db.products[0].cost,0);
  assert.equal(scope.db.stockMovements.at(-1).reason,'purchase-cancellation');
  assert.ok(scope.rendered);

  // Later movements alone must not block cancellation when current stock and value
  // safely cover the original purchase reversal. The later receipt remains in the ledger.
  const later=makePurchaseScope({later:true});
  await executeActualFunction(source,'cancelPurchase',later)('purchase-1');
  assert.ok(later.db.purchases[0].cancelledAt,'safe cancellation is allowed after a later stock movement');
  assert.equal(later.db.products[0].qty,0,'only the original purchase quantity is reversed');
  assert.equal(later.db.stockMovements.filter(row=>row.id==='later-move').length,1,'later stock movement is retained');
  assert.equal(later.db.stockMovements.at(-1).reason,'purchase-cancellation','append-only purchase compensation is recorded');

  for(const options of [{paid:50},{paid:null},{stock:2}]){
    const blocked=makePurchaseScope(options);
    await executeActualFunction(source,'cancelPurchase',blocked)('purchase-1');
    assert.equal(blocked.db.purchases[0].cancelledAt,null,'unverified or unsafe purchase cancellation stays blocked');
    assert.equal(blocked.db.products[0].qty,options.stock??3,'blocked cancellation does not alter stock');
  }
  const failed=makePurchaseScope({saveResult:false});
  const failedBefore=structuredClone(failed.db);
  await executeActualFunction(source,'cancelPurchase',failed)('purchase-1');
  assert.deepEqual(failed.db,failedBefore,'failed purchase cancellation restores purchase and stock records');
}

// Actual inventory archive/restore handlers enforce zero stock and active consumption links,
// retain purchase/stock history, and record the Owner action.
function makeProductScope(db) {
  const scope={db,notice:'',rendered:false,inventoryShowArchived:false};
  scope.confirm=()=>true;scope.save=()=>true;scope.render=()=>{scope.rendered=true;};
  scope.notify=message=>{scope.notice=String(message);};
  return scope;
}
{
  const scope=makeProductScope({business:{name:'Owner'},products:[{id:'prod-1',name:'Empty chemical',qty:0,unit:'litre',purchaseHistory:[{id:'purchase-history-1'}]}],services:[]});
  const archive=executeActualFunction(functionSource('function archiveProduct(productId){'),'archiveProduct',scope);
  const restore=executeActualFunction(functionSource('function restoreProduct(productId){'),'restoreProduct',scope);
  archive('prod-1');
  assert.ok(scope.db.products[0].archivedAt);
  assert.equal(scope.db.products[0].purchaseHistory.length,1,'archiving never deletes purchase history');
  assert.equal(scope.db.products[0].archiveHistory[0].action,'archive');
  restore('prod-1');
  assert.equal(scope.db.products[0].archivedAt,undefined);
  assert.equal(scope.db.products[0].archiveHistory.at(-1).action,'restore');
  assert.equal(scope.inventoryShowArchived,false);

  const stockBlocked=makeProductScope({products:[{id:'prod-stock',name:'Used chemical',qty:2,unit:'litre'}],services:[]});
  const archiveStock=executeActualFunction(functionSource('function archiveProduct(productId){'),'archiveProduct',stockBlocked);
  archiveStock('prod-stock');
  assert.equal(stockBlocked.db.products[0].archivedAt,undefined);
  assert.ok(stockBlocked.notice.includes('still has 2'));

  const linkedBlocked=makeProductScope({products:[{id:'prod-linked',name:'Linked chemical',qty:0,unit:'litre'}],services:[{id:'svc-1',consumption:[{productId:'prod-linked'}]}]});
  const archiveLinked=executeActualFunction(functionSource('function archiveProduct(productId){'),'archiveProduct',linkedBlocked);
  archiveLinked('prod-linked');
  assert.equal(linkedBlocked.db.products[0].archivedAt,undefined);
  assert.ok(linkedBlocked.notice.includes('service consumption rule'));
}

console.log('PASS: actual invoice cancellation, ordinary receipt reversal, supplier purchase cancellation and inventory archive/restore handlers with rollback and history safeguards.');
console.log('NOTE: these are controlled source-harness tests; production/staging ledger operations and physical platform tests remain separate acceptance gates.');
