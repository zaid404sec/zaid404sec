import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { readFile } from 'node:fs/promises';
import {buildPurchaseStockMovementPlan,buildPurchaseV2Parent,isVersion2Purchase,mergePurchaseParentsById,moneyToPaise,paiseToMoney,purchaseItemsSummary,readPurchaseLines,stablePurchaseStringify} from '../src/purchase-model.mjs';
const products=[['shampoo','Wash Shampoo','bottle'],['cloth','Microfiber Cloth','piece'],['polish','Premium Polish','bottle'],['freshener','Air Freshener','piece'],['brush','Cleaning Brush','piece'],['detergent','Vehicle Detergent','pack'],['bulk','Bulk Liquid','kg']].map(([id,name,unit])=>({id,name,unit}));
const draft={id:'purchase-v2-001',date:'2027-01-01',supplier:'PAC Test Supplier',paymentTerms:'40days',dueDate:'2027-02-10',createdAt:100,updatedAt:200,paymentHistory:[],lines:[
 {id:'l1',productId:'shampoo',qty:2,unit:'bottle',unitConversionFactor:1,unitCost:250},
 {id:'l2',productId:'cloth',qty:6,unit:'piece',unitConversionFactor:1,unitCost:80},
 {id:'l3',productId:'polish',qty:1,unit:'bottle',unitConversionFactor:1,unitCost:450},
 {id:'l4',productId:'freshener',qty:3,unit:'piece',unitConversionFactor:1,unitCost:100},
 {id:'l5',productId:'brush',qty:2,unit:'piece',unitConversionFactor:1,unitCost:120},
 {id:'l6',productId:'detergent',qty:1,unit:'pack',unitConversionFactor:1,unitCost:350}
]};
const original=JSON.stringify(draft),p=buildPurchaseV2Parent(draft,products);
assert.equal(JSON.stringify(draft),original);
assert.equal(p.purchaseSchemaVersion,2);assert.equal(p.totalPaise,232000);assert.equal(p.total,2320);assert.equal(p.lines.length,6);
assert.equal(new Set(p.lines.map(x=>x.id)).size,6);assert.equal(new Set(p.lines.map(x=>x.stockMovementId)).size,6);
assert.equal(Object.hasOwn(p,'productId'),false);assert.equal(Object.hasOwn(p,'qty'),false);assert.ok(Array.isArray(p.paymentHistory));
assert.equal(purchaseItemsSummary(p,products).split('; ').length,6);assert.equal(readPurchaseLines(p,products).length,6);
const movementPlan=buildPurchaseStockMovementPlan(p,products);
assert.equal(movementPlan.length,6,'one append-only stock movement is planned per purchase line');
assert.equal(new Set(movementPlan.map(x=>x.id)).size,6,'line movement IDs are stable and unique');
assert.equal(movementPlan.reduce((sum,x)=>sum+x.valueDelta,0),2320,'movement values reconcile to the parent supplier total');
assert.equal(movementPlan.reduce((sum,x)=>sum+x.delta,0),15,'base quantities reconcile across all six stock lines');
assert.ok(movementPlan.every(x=>x.reason==='purchase'&&x.sourceId===p.id&&x.delta>0));
assert.equal(moneyToPaise(0.1+0.2),30);assert.equal(paiseToMoney(232000),2320);
assert.equal(stablePurchaseStringify(buildPurchaseV2Parent(p,products)),stablePurchaseStringify(p));
const converted=buildPurchaseV2Parent({id:'conv',date:'2027-01-01',supplier:'PAC',createdAt:1,updatedAt:2,paymentHistory:[],lines:[
 {id:'grams',productId:'bulk',qty:500,unit:'g',unitConversionFactor:.001,unitCost:.02},
 {id:'free',productId:'cloth',qty:1,unit:'piece',unitConversionFactor:1,unitCost:0}
]},products);
assert.equal(converted.lines[0].baseQty,.5);assert.equal(converted.lines[0].lineTotalPaise,1000);assert.equal(converted.lines[0].baseUnitCost,20);
const legacy={id:'legacy-p',date:'2026-12-01',supplier:'Old Supplier',productId:'bulk',qty:5,unit:'kg',unitConversionFactor:1,baseQty:5,unitCost:20,total:100,paymentHistory:[]};
const before=JSON.stringify(legacy),view=readPurchaseLines(legacy,products);
assert.equal(view.length,1);assert.equal(view[0].legacy,true);assert.equal(view[0].id,'legacy_legacy-p');assert.equal(JSON.stringify(legacy),before);assert.equal(legacy.lines,undefined);
assert.throws(()=>buildPurchaseV2Parent({...draft,lines:[draft.lines[0],{...draft.lines[1],id:'l1'}]},products),/unique/);
assert.throws(()=>buildPurchaseV2Parent({...draft,lines:[{...draft.lines[0],productId:'missing'},draft.lines[1]]},products),/active inventory item/);
assert.throws(()=>buildPurchaseV2Parent({...draft,lines:[{...draft.lines[0],qty:0},draft.lines[1]]},products),/quantity/);
assert.throws(()=>buildPurchaseV2Parent({...draft,lines:[{...draft.lines[0],unitConversionFactor:0},draft.lines[1]]},products),/conversion factor/);
assert.throws(()=>buildPurchaseV2Parent({...draft,lines:[{...draft.lines[0],unitConversionFactor:undefined},draft.lines[1]]},products),/explicit/);
assert.throws(()=>buildPurchaseV2Parent({...draft,lines:[{...draft.lines[0],unitCost:-1},draft.lines[1]]},products),/non-negative/);
assert.throws(()=>buildPurchaseV2Parent({...draft,legacyOpeningPaidAmount:2321},products),/exceed/);
assert.throws(()=>readPurchaseLines({purchaseSchemaVersion:2,id:'broken',lines:[]},products),/Invalid version-2/);
assert.equal(isVersion2Purchase(p),true);
const older={...p,updatedAt:300,lines:p.lines.slice(0,2)},newer={...p,updatedAt:400};
assert.equal(mergePurchaseParentsById([older],[newer])[0].lines.length,6);
assert.equal(mergePurchaseParentsById([older],[],{[p.id]:350}).length,0);
assert.equal(mergePurchaseParentsById([older],[newer])[0].lines.length,6);
const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
const sql=await readFile(new URL('../cloud-sync-setup.sql',import.meta.url),'utf8');
const pkg=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));
const build=await readFile(new URL('./prepare-assets.mjs',import.meta.url),'utf8');
const androidWorkflow=await readFile(new URL('../../.github/workflows/build-installers.yml',import.meta.url),'utf8');
const electronBuilder=await readFile(new URL('../electron-builder.yml',import.meta.url),'utf8');
const bundle=await readFile(new URL('../purchase-model.bundle.js',import.meta.url),'utf8');
const serviceWorker=await readFile(new URL('../sw.js',import.meta.url),'utf8');
const runtimeModelBundles=['purchase-model.bundle.js','service-model.bundle.js','staff-attendance-message-model.bundle.js'];
for(const bundle of runtimeModelBundles){
  assert.ok(html.includes('./'+bundle),bundle+' is referenced by the app HTML');
  assert.ok(build.includes(bundle),bundle+' is generated by prepare-assets');
  assert.ok(androidWorkflow.includes(bundle),bundle+' is copied into the Android www package');
  assert.ok(electronBuilder.includes('- '+bundle),bundle+' is included in the Windows Electron package allow-list');
}
function source(name){let i=html.indexOf('  async function '+name+'(');if(i<0)i=html.indexOf('  function '+name+'(');assert.ok(i>=0,name+' source exists');const ends=[html.indexOf('\n  function ',i+10),html.indexOf('\n  async function ',i+10)].filter(x=>x>i);return html.slice(i,ends.length?Math.min(...ends):html.length)}
const tag=html.indexOf('purchase-model.bundle.js');assert.ok(tag>=0&&html.indexOf('<script>',tag)>tag);
assert.match(build,/purchase-model\.mjs/);assert.match(pkg.scripts.validate,/pac-purchase-model-regression\.mjs/);
for(const fn of ['addPurchaseForm','savePurchaseEdit','cancelPurchase','deletePurchasePermanently','openPurchasePaymentForm','applyPurchasePaymentCorrection','reversePurchasePayment'])assert.match(source(fn),/purchaseSchemaVersion|isVersion2Purchase|requireOnlineWorkspaceOwner/,fn+' version-2 guard');
assert.match(source('canPermanentlyDeletePurchase'),/isVersion2Purchase/);assert.match(source('purchaseBaseQuantity'),/purchaseSchemaVersion/);
assert.match(source('purchaseV2StockLedgerState'),/Original stock movement or correction anchor is missing/);
assert.match(source('purchaseV2StockLedgerState'),/Later stock movements depend on this purchase/);
assert.match(source('savePurchaseV2Edit'),/commitPurchaseMutation/);
assert.match(source('openPurchaseV2EditForm'),/Correction reason/);
assert.match(source('deletePurchasePermanently'),/purchaseDeletionAudit/);
assert.match(source('cancelPurchase'),/cancellationHistory/);
assert.match(source('purchases'),/purchaseItemSummary/);assert.match(source('purchases'),/purchaseQuantitySummary/);
assert.match(html,/purchaseItemSummary\(p\)/);
const a=sql.indexOf('create or replace function public.washdesk_merge_records'),b=sql.indexOf('-- Explicit schema gate',a);
assert.ok(a>=0&&b>a);const merge=sql.slice(a,b);assert.match(merge,/jsonb_array_elements/);assert.match(merge,/select distinct on \(item->>'id'\) item/);assert.match(merge,/jsonb_agg\(item order by item->>'id'\)/);
assert.match(sql,/'purchases', 'expenses'/);assert.doesNotMatch(sql,/create table if not exists public\.washdesk_purchase_lines/i);
const cm=html.slice(html.indexOf('function mergeWashDeskData('),html.indexOf('\n  function receiveCloudData',html.indexOf('function mergeWashDeskData(')));
assert.match(cm,/'purchases'/);assert.match(cm,/record\.id/);assert.match(cm,/record\.updatedAt/);

const multiLineForm=html.slice(html.indexOf('function addMultiLinePurchaseForm('),html.indexOf('\n  function addPurchaseForm(existing=null)',html.indexOf('function addMultiLinePurchaseForm(')));
assert.ok(multiLineForm.length>0,'multi-line purchase creation form exists');
assert.match(multiLineForm,/data-purchase-line-row/);
assert.match(multiLineForm,/data-remove-purchase-line/);
assert.match(multiLineForm,/id="add-purchase-line"/);
assert.match(multiLineForm,/buildPurchaseV2Parent/);
assert.match(multiLineForm,/buildPurchaseStockMovementPlan/);
assert.match(multiLineForm,/recordStockCorrectionMovement/);
assert.match(multiLineForm,/commitPurchaseMutation\(before,'Multi-line purchase'\)/);
assert.match(multiLineForm,/snapshotDatabase\(\)/);
assert.match(multiLineForm,/restoreDatabase\(before\)/);
assert.match(multiLineForm,/Retry save with same voucher IDs/);
assert.match(multiLineForm,/movementsConfirmed/);
assert.match(multiLineForm,/stockGroups/);
assert.match(multiLineForm,/form\.elements\.voucherId/);
assert.match(multiLineForm,/plusDays/,'due-date helper is local and UTC safe');
assert.match(html,/if\(!existing\)\{addMultiLinePurchaseForm\(\);return\}/);

console.log('PASS: UNIT-014/015 multi-line model and UI source, six-line ₹2,320 fixture, paise arithmetic, one movement per line, unit conversion, legacy compatibility, whole-parent sync, atomic Owner commit, rollback and retry guards.');


// Verify the exact esbuild output that Android and Windows load at runtime.
const runtimeSandbox={console,setTimeout,clearTimeout,TextEncoder,TextDecoder,URL,URLSearchParams,structuredClone};
runtimeSandbox.window=runtimeSandbox;
runtimeSandbox.globalThis=runtimeSandbox;
runInNewContext(bundle,runtimeSandbox,{timeout:2000});
const packagedModel=runtimeSandbox.PrimeAutoCarePurchaseModel;
assert.ok(packagedModel,'generated purchase-model.bundle.js must expose window.PrimeAutoCarePurchaseModel');
for(const name of ['buildPurchaseV2Parent','buildPurchaseStockMovementPlan','snapshotPurchaseDraft','restorePurchaseDraftWithInventoryItem']){
  assert.equal(typeof packagedModel[name],'function','generated purchase bundle exports '+name);
}
const packagedPurchase=packagedModel.buildPurchaseV2Parent(draft,products);
const packagedMoves=packagedModel.buildPurchaseStockMovementPlan(packagedPurchase,products);
assert.equal(packagedPurchase.totalPaise,p.totalPaise,'built bundle must preserve the source-model voucher total');
assert.equal(packagedMoves.length,6,'built bundle must create the expected stock movement for each tracked line');
assert.equal(packagedMoves.reduce((sum,x)=>sum+x.valueDelta,0),p.total,'built stock movement values must reconcile to the supplier voucher');
assert.match(serviceWorker,/prime-auto-care-shell-v58/,'PWA core cache is versioned for the feature-bundle change');
for(const bundleName of ['purchase-model.bundle.js','service-model.bundle.js','staff-attendance-message-model.bundle.js','marketing-crm.bundle.js']){
  assert.ok(serviceWorker.includes("'./"+bundleName+"'"),'PWA offline core must cache '+bundleName);
}
const multilineRuntime=source('addMultiLinePurchaseForm');
assert.match(multilineRuntime,/__PACPurchaseModelRetryRunning/,'missing purchase bundle triggers a guarded runtime recovery');
assert.match(multilineRuntime,/pac-retry=/,'runtime recovery uses a cache-busting URL');
assert.match(multilineRuntime,/retry\.onerror/,'runtime recovery reports a failed asset load without saving a purchase');
assert.match(multilineRuntime,/addMultiLinePurchaseForm\(draft\)/,'runtime recovery restores the original purchase draft after loading');
console.log('PASS: source model, generated browser bundle, multi-line totals/stock movements, runtime cache recovery and offline core asset coverage.');
