import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildInventoryItemRecord, buildPurchaseStockMovementPlan, buildPurchaseV2Parent, defaultPurchaseUnit, findActiveInventoryItemDuplicate, normalizeInventoryItemSku, snapshotPurchaseDraft, restorePurchaseDraftWithInventoryItem } from '../src/purchase-model.mjs';

const tracked=buildInventoryItemRecord({name:'  Premium   Shampoo  ',category:'Chemicals',sku:' pac-001 ',baseUnit:'Piece',purchaseUnits:[{unit:'Bottle',conversionFactor:1},{unit:'Carton',conversionFactor:12}],stockTracked:true},[],{id:'new-item-1',now:1000});
assert.equal(tracked.name,'Premium Shampoo');assert.equal(tracked.sku,'PAC-001');assert.deepEqual(tracked.purchaseUnits,[{unit:'Piece',conversionFactor:1},{unit:'Bottle',conversionFactor:1},{unit:'Carton',conversionFactor:12}]);assert.deepEqual(defaultPurchaseUnit(tracked),{unit:'Bottle',conversionFactor:1});
assert.equal(tracked.qty,0);assert.equal(tracked.stockOpeningQty,0);assert.equal(tracked.cost,0);assert.equal(tracked.createdAt,1000);assert.equal(tracked.updatedAt,1000);assert.equal(normalizeInventoryItemSku(' pac 001 '),'PAC 001');
const untracked=buildInventoryItemRecord({name:'Waste Disposal Service',category:'Services',baseUnit:'Visit',purchaseUnits:[{unit:'Visit',conversionFactor:1}],stockTracked:false},[tracked],{id:'new-item-2',now:2000});
assert.equal(untracked.stockTracked,false);assert.equal(untracked.qty,0);assert.equal(untracked.stockOpeningQty,0);
assert.equal(findActiveInventoryItemDuplicate({name:'premium shampoo'},[tracked])?.product.id,tracked.id);assert.equal(findActiveInventoryItemDuplicate({name:'Other',sku:'pac-001'},[tracked])?.reason,'sku');
assert.equal(findActiveInventoryItemDuplicate({name:'Premium Shampoo'},[{...tracked,archivedAt:900}]),null);assert.equal(findActiveInventoryItemDuplicate({name:'Premium Shampoo'},[tracked],tracked.id),null);
assert.throws(()=>buildInventoryItemRecord({name:'Premium Shampoo',category:'Chemicals',baseUnit:'Piece'},[tracked],{id:'duplicate',now:3}),/same name/);
assert.throws(()=>buildInventoryItemRecord({name:'Other',category:'Chemicals',sku:'PAC-001',baseUnit:'Piece'},[tracked],{id:'duplicate-sku',now:3}),/same SKU/);
assert.throws(()=>buildInventoryItemRecord({name:'Bad',category:'Chemicals',baseUnit:'Piece',purchaseUnits:[{unit:'Box',conversionFactor:0}]},[],{id:'bad',now:4}),/positive base-unit conversion/);
assert.throws(()=>buildInventoryItemRecord({name:'Conflict',category:'Chemicals',baseUnit:'Piece',purchaseUnits:[{unit:'Piece',conversionFactor:12}]},[],{id:'bad',now:4}),/conflicting conversion factors/);
assert.throws(()=>buildInventoryItemRecord({name:'Missing base',category:'Chemicals',baseUnit:''},[],{id:'bad',now:4}),/Base stock unit is required/);
assert.throws(()=>buildInventoryItemRecord({name:'Too many',category:'Chemicals',baseUnit:'Piece',purchaseUnits:Array.from({length:13},(_,i)=>({unit:'Pack'+i,conversionFactor:i+1}))},[],{id:'bad',now:4}),/maximum of 12/);

const draft={voucherId:'voucher-stable-1',createdAt:123456,header:{date:'2027-01-01',supplier:'Supplier A',paymentTerms:'5days',dueDate:'2027-01-06',ref:'INV-7',note:'keep this note'},lines:[{id:'line-1',productId:'existing-1',unit:'Carton',factor:'12',qty:'2.5',cost:'120.25'},{id:'line-2',productId:'',unit:'Piece',factor:'1',qty:'4',cost:'20.00'}],focusLineId:'line-2',pendingItemId:'stable-item-id',pendingItemAt:555000};
const snapshot=snapshotPurchaseDraft(draft);assert.deepEqual(snapshot,draft);assert.notStrictEqual(snapshot,draft);assert.notStrictEqual(snapshot.lines,draft.lines);
const restored=restorePurchaseDraftWithInventoryItem(snapshot,'line-2',tracked);
assert.equal(restored.voucherId,draft.voucherId);assert.equal(restored.createdAt,draft.createdAt);assert.deepEqual(restored.header,draft.header);assert.deepEqual(restored.lines[0],draft.lines[0]);
assert.equal(restored.lines[1].id,'line-2');assert.equal(restored.lines[1].productId,tracked.id);assert.equal(restored.lines[1].unit,'Bottle');assert.equal(restored.lines[1].factor,'1');assert.equal(restored.lines[1].qty,'4');assert.equal(restored.lines[1].cost,'20.00');
assert.equal(restored.focusLineId,'line-2');assert.equal(restored.pendingItemId,null);assert.equal(restored.pendingItemAt,null);assert.equal(draft.lines[1].productId,'');
assert.throws(()=>snapshotPurchaseDraft({...draft,lines:[draft.lines[0],draft.lines[0]]}),/unique/);assert.throws(()=>restorePurchaseDraftWithInventoryItem(draft,'missing',tracked),/could not be found/);

const purchase=buildPurchaseV2Parent({id:'purchase-stock-mix',date:'2027-01-01',supplier:'Synthetic Supplier',createdAt:1,updatedAt:1,paymentHistory:[],lines:[{id:'tracked-line',productId:tracked.id,qty:2,unit:'Carton',unitConversionFactor:12,unitCost:100},{id:'untracked-line',productId:untracked.id,qty:1,unit:'Visit',unitConversionFactor:1,unitCost:50}]},[tracked,untracked]);
assert.equal(purchase.total,250);assert.equal(purchase.totalPaise,25000);
const movements=buildPurchaseStockMovementPlan(purchase,[tracked,untracked]);assert.equal(movements.length,1);assert.equal(movements[0].productId,tracked.id);assert.equal(movements[0].delta,24);assert.equal(movements[0].valueDelta,200);

const app=await readFile(new URL('../index.html',import.meta.url),'utf8');
function sourceOf(name){const a=app.indexOf('  async function '+name+'(')>=0?app.indexOf('  async function '+name+'('):app.indexOf('  function '+name+'(');assert.ok(a>=0,'missing source '+name);const ends=[app.indexOf('\n  function ',a+10),app.indexOf('\n  async function ',a+10)].filter(x=>x>a);return app.slice(a,ends.length?Math.min(...ends):app.length);}
const purchaseForm=sourceOf('addMultiLinePurchaseForm'),itemForm=sourceOf('openPurchaseInventoryItemForm'),persist=sourceOf('persistPurchaseInventoryItem'),ownerGate=sourceOf('requireOnlineWorkspaceOwner'),commit=sourceOf('commitPurchaseMutation'),returnDraft=sourceOf('returnToPurchaseDraft');
for(const p of [/data-create-inventory-item/,/captureDraft/,/focusLineId/,/pendingItemId/,/defaultPurchaseUnit/,/expectedMovements/,/stockTracked!==false/])assert.match(purchaseForm,p);
for(const p of [/buildInventoryItemRecord/,/findActiveInventoryItemDuplicate/,/restorePurchaseDraftWithInventoryItem/,/itemCreatedAt/,/pendingItemAt/,/Retry save & return to Purchase/,/itemControls\.forEach\(control=>control\.disabled=true\)/,/restoreItemControls\(\)/,/No opening stock was added/,/Back to Purchase/])assert.match(itemForm,p);
assert.match(persist,/requireOnlineWorkspaceOwner/);assert.match(persist,/commitPurchaseMutation/);assert.match(ownerGate,/workspace\.role!=='owner'/);assert.match(ownerGate,/navigator\.onLine/);assert.match(commit,/confirmed!==true/);assert.match(commit,/restoreDatabase\(snapshot\)/);
assert.match(app,/if\(returnToPurchaseDraft\(\)\)return/);assert.match(app,/if\(!purchaseDraftReturn\)closeModal\(\)/);assert.match(app,/product\.stockTracked===false\)return true/);assert.match(app,/p\.stockTracked===false\?'Not tracked'/);
const returnScope={purchaseDraftReturn:draft,restored:null,addMultiLinePurchaseForm(value){this.restored=value;}};
const returned=new Function('scope','with(scope){'+returnDraft+';return returnToPurchaseDraft;}')(returnScope)();
assert.equal(returned,true);assert.equal(returnScope.purchaseDraftReturn,null);assert.deepEqual(returnScope.restored,draft);

// Execute the real Owner gate, purchase commit and item-persistence functions with isolated state.
function harness({role='owner',online=true,localSave=true,cloudAck=true}={}){
 const notices=[],scope={db:{products:[]},navigator:{onLine:online},window:{WashDeskCloud:{getWorkspace:()=>({workspace_id:'workspace-test',role}),syncNow:async()=>cloudAck,cancelPendingPush(){},schedulePush(){}}},notify:msg=>notices.push(String(msg)),snapshotDatabase:()=>JSON.stringify(scope.db),restoreDatabase:s=>{scope.db=JSON.parse(s);},save:()=>localSave};
 const funcs=new Function('scope','with(scope){'+ownerGate+'\n'+commit+'\n'+persist+';return {persistPurchaseInventoryItem};}')(scope);
 return {scope,funcs,notices};
}
const candidate={...tracked,id:'persisted-test-item'};
{const h=harness();assert.equal(await h.funcs.persistPurchaseInventoryItem(candidate),true);assert.equal(h.scope.db.products[0].id,candidate.id);}
{const h=harness({role:'member'});assert.equal(await h.funcs.persistPurchaseInventoryItem(candidate),false);assert.equal(h.scope.db.products.length,0);assert.match(h.notices.join(' '),/Workspace Owner/);}
{const h=harness({online:false});assert.equal(await h.funcs.persistPurchaseInventoryItem(candidate),false);assert.equal(h.scope.db.products.length,0);assert.match(h.notices.join(' '),/Reconnect/);}
{const h=harness({localSave:false});assert.equal(await h.funcs.persistPurchaseInventoryItem(candidate),false);assert.equal(h.scope.db.products.length,0);assert.match(h.notices.join(' '),/could not be saved locally/);}
{const h=harness({cloudAck:false});assert.equal(await h.funcs.persistPurchaseInventoryItem(candidate),false);assert.equal(h.scope.db.products.length,0);assert.match(h.notices.join(' '),/rolled back/);assert.equal(await h.funcs.persistPurchaseInventoryItem(candidate),false);assert.equal(h.scope.db.products.length,0);}
console.log('PASS: UNIT-016 draft-safe item creation model, normalized duplicates, explicit conversion, zero-opening-stock, non-stock movement suppression, draft restoration, Owner gate and canonical-save rollback/retry.');
