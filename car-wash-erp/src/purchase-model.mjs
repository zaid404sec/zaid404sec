const MONEY=100,QUANTITY=1000000,MAX_LINES=100;
const text=(v,label,max=200)=>{const s=String(v??'').trim();if(!s||s.length>max)throw Error(label+' is required (max '+max+' characters).');return s};
const clone=v=>JSON.parse(JSON.stringify(v));
const roundQty=v=>{const n=Number(v);if(!Number.isFinite(n))throw Error('Quantity must be finite.');return Math.round((n+Number.EPSILON)*QUANTITY)/QUANTITY};
const roundTo=(v,p=6)=>{const n=10**p;return Math.round((Number(v)+Number.EPSILON)*n)/n};
export function moneyToPaise(value,label='Amount'){const n=Number(value);if(!Number.isFinite(n)||n<0)throw Error(label+' must be non-negative.');const p=Math.round((n+Number.EPSILON)*MONEY);if(!Number.isSafeInteger(p))throw Error(label+' exceeds paise precision.');return p}
export function paiseToMoney(p){if(!Number.isSafeInteger(p)||p<0)throw Error('Invalid paise amount.');return p/MONEY}
export function isVersion2Purchase(p){return Number(p?.purchaseSchemaVersion)===2}
function lineRecord(line,parentId,products,archivedOk=false){
 if(!line||typeof line!=='object')throw Error('Purchase line must be an object.');
 const id=text(line.id,'Line ID',180),productId=text(line.productId,'Inventory item ID',180);
 const product=(Array.isArray(products)?products:[]).find(x=>String(x?.id)===productId);
 if(!archivedOk&&(!product||product.archivedAt))throw Error('Purchase line '+id+' must reference an active inventory item.');
 const productNameSnapshot=text(line.productNameSnapshot||product?.name,'Item-name snapshot',180);
 const qty=Number(line.qty);if(!Number.isFinite(qty)||qty<=0)throw Error('Purchase line '+id+' quantity must be positive.');
 if(line.unitConversionFactor===undefined||line.unitConversionFactor===null||line.unitConversionFactor==='')throw Error('Purchase line '+id+' requires an explicit conversion factor.');
 const factor=Number(line.unitConversionFactor);if(!Number.isFinite(factor)||factor<=0)throw Error('Purchase line '+id+' conversion factor must be positive.');
 const unit=text(line.unit,'Purchase unit',24),baseQty=roundQty(qty*factor);if(baseQty<=0)throw Error('Purchase line '+id+' base quantity is invalid.');
 if(line.baseQty!=null&&Math.abs(roundQty(line.baseQty)-baseQty)>0.000001)throw Error('Purchase line '+id+' base quantity mismatch.');
 const unitCostPaise=line.unitCostPaise!==undefined?Number(line.unitCostPaise):moneyToPaise(line.unitCost,'Unit cost');
 if(!Number.isSafeInteger(unitCostPaise)||unitCostPaise<0)throw Error('Purchase line '+id+' unit cost must be non-negative paise.');
 if(line.unitCost!==undefined&&moneyToPaise(line.unitCost,'Unit cost')!==unitCostPaise)throw Error('Unit cost fields disagree.');
 const totalPaise=Math.round(qty*unitCostPaise);if(!Number.isSafeInteger(totalPaise)||totalPaise<0)throw Error('Line total exceeds paise precision.');
 if(line.lineTotalPaise!==undefined&&Number(line.lineTotalPaise)!==totalPaise)throw Error('Line total paise mismatch.');
 if(line.total!==undefined&&moneyToPaise(line.total,'Line total')!==totalPaise)throw Error('Line total mismatch.');
 const stockMovementId='stock_purchase_'+parentId+'_'+id;
 if(line.stockMovementId&&String(line.stockMovementId)!==stockMovementId)throw Error('Line stock movement ID is not deterministic.');
 return {id,productId,productNameSnapshot,qty,unit,unitConversionFactor:factor,baseQty,unitCostPaise,unitCost:paiseToMoney(unitCostPaise),baseUnitCost:roundTo(totalPaise/MONEY/baseQty,6),lineTotalPaise:totalPaise,total:paiseToMoney(totalPaise),stockMovementId};
}
export function buildPurchaseV2Parent(parent,products){
 if(!parent||typeof parent!=='object')throw Error('Purchase voucher is required.');
 const id=text(parent.id,'Voucher ID',180),date=text(parent.date,'Purchase date',10),supplier=text(parent.supplier,'Supplier',180);
 if(!Array.isArray(parent.lines)||parent.lines.length<2||parent.lines.length>MAX_LINES)throw Error('Version-2 voucher requires 2–100 lines.');
 const seen=new Set(),lines=parent.lines.map(x=>{const l=lineRecord(x,id,products);if(seen.has(l.id))throw Error('Line IDs must be unique.');seen.add(l.id);return l});
 const totalPaise=lines.reduce((s,l)=>s+l.lineTotalPaise,0);if(!Number.isSafeInteger(totalPaise))throw Error('Voucher total exceeds paise precision.');
 const paymentHistory=parent.paymentHistory===undefined?[]:clone(parent.paymentHistory);if(!Array.isArray(paymentHistory))throw Error('Payment history must be an array on the parent voucher.');
 const opening=moneyToPaise(parent.legacyOpeningPaidAmount??0,'Opening paid amount');
 const paid=paymentHistory.reduce((s,p)=>{if(!p||typeof p!=='object')throw Error('Invalid supplier payment record.');return s+(p.status==='reversed'?0:moneyToPaise(p.amount,'Supplier payment'))},opening);
 if(!Number.isSafeInteger(paid)||paid>totalPaise)throw Error('Supplier payments exceed the voucher total.');
 const out=clone(parent);
 ['productId','productNameSnapshot','qty','unit','unitConversionFactor','baseQty','baseUnitCost','unitCost','lines','total','totalPaise','purchaseSchemaVersion'].forEach(k=>delete out[k]);
 Object.assign(out,{id,date,supplier,purchaseSchemaVersion:2,lines,totalPaise,total:paiseToMoney(totalPaise),legacyOpeningPaidAmount:paiseToMoney(opening),paymentHistory});
 out.createdAt=Number.isFinite(Number(parent.createdAt))?Number(parent.createdAt):Date.now();
 out.updatedAt=Number.isFinite(Number(parent.updatedAt))?Number(parent.updatedAt):out.createdAt;
 return out;
}
export function readPurchaseLines(purchase,products=[]){
 if(!purchase||typeof purchase!=='object')return [];
 const list=Array.isArray(products)?products:[];
 if(isVersion2Purchase(purchase)){
  if(!Array.isArray(purchase.lines)||purchase.lines.length<2||purchase.lines.length>MAX_LINES)throw Error('Invalid version-2 purchase line collection.');
  const id=text(purchase.id,'Voucher ID',180),seen=new Set();
  return purchase.lines.map(x=>{const l=lineRecord(x,id,list,true);if(seen.has(l.id))throw Error('Duplicate purchase line ID.');seen.add(l.id);return {...l,legacy:false}});
 }
 const productId=String(purchase.productId||'');if(!productId)return [];
 const product=list.find(x=>String(x?.id)===productId),qty=Number(purchase.qty)||0,raw=purchase.unitConversionFactor;
 const factor=raw===undefined||raw===null||raw===''?1:Number(raw),validFactor=Number.isFinite(factor)&&factor>0?factor:null;
 const baseRaw=Number(purchase.baseQty),baseQty=purchase.baseQty!=null&&Number.isFinite(baseRaw)&&baseRaw>=0?roundQty(baseRaw):(validFactor===null||qty<0?null:roundQty(qty*validFactor));
 const unitCost=Number(purchase.unitCost)||0,total=Number.isFinite(Number(purchase.total))&&Number(purchase.total)>=0?Number(purchase.total):Math.max(0,qty*unitCost),paise=moneyToPaise(total,'Historical total');
 const legacyId=String(purchase.id||'unidentified').slice(0,150);
 return [{id:'legacy_'+legacyId,productId,productNameSnapshot:String(product?.name||purchase.productName||'Historical inventory item'),qty,unit:String(purchase.unit||product?.unit||'unit'),unitConversionFactor:validFactor,baseQty,unitCost,unitCostPaise:moneyToPaise(unitCost,'Historical unit cost'),baseUnitCost:Number(purchase.baseUnitCost)||(baseQty>0?roundTo(total/baseQty,6):0),lineTotalPaise:paise,totalPaise:paise,total,stockMovementId:'stock_purchase_'+String(purchase.id||'unidentified')+'_'+productId,legacy:true}];
}
export function purchaseItemsSummary(p,products=[]){return readPurchaseLines(p,products).map(x=>x.productNameSnapshot+' × '+String(x.qty)+' '+x.unit).join('; ')}
export function buildSupplierPaymentReportRows(purchases=[],dateKey=''){
 const rows=[];
 for(const purchase of Array.isArray(purchases)?purchases:[]){
  for(const payment of Array.isArray(purchase?.paymentHistory)?purchase.paymentHistory:[]){
   if(!payment||payment.entryType==='reversal'||payment.status==='reversed'||String(payment.date||'')!==String(dateKey||''))continue;
   const amountPaise=payment.amountPaise!==undefined?Number(payment.amountPaise):moneyToPaise(payment.amount,'Supplier payment report');
   if(!Number.isSafeInteger(amountPaise)||amountPaise<=0||moneyToPaise(payment.amount,'Supplier payment report')!==amountPaise)throw Error('Supplier payment '+String(payment.id||'')+' has inconsistent amount/paise values.');
   rows.push({Date:String(payment.date||dateKey),Supplier:String(purchase.supplier||'Supplier'),Purchase:String(purchase.ref||purchase.id||''),Method:String(payment.method||'Other'),Amount:paiseToMoney(amountPaise),AmountPaise:amountPaise,Reference:String(payment.reference||''),Note:String(payment.note||''),PaymentId:String(payment.id||'')});
  }
 }
 return rows.sort((a,b)=>a.Date.localeCompare(b.Date)||a.Supplier.localeCompare(b.Supplier)||a.PaymentId.localeCompare(b.PaymentId));
}
export function sumSupplierPaymentReportRows(rows=[],cashOnly=null){
 let total=0;
 for(const row of Array.isArray(rows)?rows:[]){const isCash=/^cash$/i.test(String(row?.Method||''));if(cashOnly===true&&!isCash||cashOnly===false&&isCash)continue;const amount=Number(row?.AmountPaise??moneyToPaise(row?.Amount,'Supplier payment report'));if(!Number.isSafeInteger(amount)||amount<0||!Number.isSafeInteger(total+amount))throw Error('Supplier payment report total exceeds safe paise precision.');total+=amount;}
 return paiseToMoney(total);
}
export function buildPurchaseStockMovementPlan(purchase,products=[]){
 if(!isVersion2Purchase(purchase))throw Error('Stock movement plans require a version-2 purchase voucher.');
 const lines=readPurchaseLines(purchase,products);
 return lines.filter(line=>products.find(p=>String(p?.id)===line.productId)?.stockTracked!==false).map(line=>({id:line.stockMovementId,lineId:line.id,productId:line.productId,delta:line.baseQty,valueDelta:paiseToMoney(line.lineTotalPaise),reason:'purchase',sourceId:String(purchase.id)}));
}
const normalizeInventoryText=value=>String(value??'').normalize('NFKC').replace(/\s+/g,' ').trim().toLocaleLowerCase('en-IN');
export function normalizeInventoryItemSku(value){return String(value??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleUpperCase('en-IN')}
export function findActiveInventoryItemDuplicate(draft,products=[],excludeId=''){
 const nameKey=normalizeInventoryText(draft?.name),skuKey=normalizeInventoryItemSku(draft?.sku);
 if(!nameKey&&!skuKey)return null;
 for(const product of Array.isArray(products)?products:[]){
  if(!product||product.archivedAt||String(product.id)===String(excludeId||''))continue;
  if(nameKey&&normalizeInventoryText(product.name)===nameKey)return {product,reason:'name'};
  const existingSku=normalizeInventoryItemSku(product.sku);
  if(skuKey&&existingSku&&existingSku===skuKey)return {product,reason:'sku'};
 }
 return null;
}
export function buildInventoryItemRecord(draft,products=[],options={}){
 if(!draft||typeof draft!=='object')throw Error('Inventory item details are required.');
 const id=text(options.id||draft.id,'Inventory item ID',180),name=text(draft.name,'Item name',120).normalize('NFKC').replace(/\s+/g,' '),category=text(draft.category,'Item group / category',80).normalize('NFKC').replace(/\s+/g,' '),baseUnit=text(draft.baseUnit,'Base stock unit',24).normalize('NFKC').replace(/\s+/g,' '),sku=normalizeInventoryItemSku(draft.sku).slice(0,50);
 const duplicate=findActiveInventoryItemDuplicate({name,sku},products,id);
 if(duplicate)throw Error('An active inventory item with the same '+(duplicate.reason==='sku'?'SKU / code':'name')+' already exists: '+String(duplicate.product.name||'Existing item')+'. Select that item instead.');
 const rows=Array.isArray(draft.purchaseUnits)?draft.purchaseUnits:[];
 if(rows.length>12)throw Error('A maximum of 12 purchase-unit mappings is supported.');
 const supported=[{unit:baseUnit,conversionFactor:1}],seen=new Map([[normalizeInventoryText(baseUnit),1]]);
 rows.forEach((row,index)=>{
  const rawUnit=String(row?.unit??'').trim(),rawFactor=row?.conversionFactor;if(!rawUnit&&!String(rawFactor??'').trim())return;
  const unit=text(rawUnit,'Purchase unit '+(index+1),24).normalize('NFKC').replace(/\s+/g,' '),factor=Number(rawFactor);
  if(!Number.isFinite(factor)||factor<=0||factor>1000000000)throw Error('Purchase unit '+unit+' needs an explicit positive base-unit conversion factor.');
  const key=normalizeInventoryText(unit),prior=seen.get(key);
  if(prior!==undefined){if(Math.abs(prior-factor)>0.000000001)throw Error('Unit '+unit+' is listed with conflicting conversion factors.');return;}
  seen.set(key,factor);supported.push({unit,conversionFactor:factor});
 });
 const now=Number(options.now??Date.now());if(!Number.isFinite(now)||now<=0)throw Error('Inventory item timestamp is invalid.');
 return {id,name,sku,category,unit:baseUnit,baseUnit,purchaseUnits:supported,defaultPurchaseUnit:(supported.find(x=>normalizeInventoryText(x.unit)!==normalizeInventoryText(baseUnit))||supported[0]).unit,stockTracked:draft.stockTracked!==false,qty:0,stockOpeningQty:0,minQty:0,cost:0,sellPrice:0,taxRate:0,hsn:'',createdAt:now,updatedAt:now};
}
export function defaultPurchaseUnit(product){
 const base=String(product?.baseUnit||product?.unit||'unit'),units=Array.isArray(product?.purchaseUnits)?product.purchaseUnits:[];
 const preferred=units.find(x=>normalizeInventoryText(x?.unit)!==normalizeInventoryText(base)&&Number(x?.conversionFactor)>0)||units.find(x=>Number(x?.conversionFactor)>0);
 return preferred?{unit:String(preferred.unit),conversionFactor:Number(preferred.conversionFactor)}:{unit:base,conversionFactor:1};
}
export function snapshotPurchaseDraft(draft){
 if(!draft||typeof draft!=='object')throw Error('Purchase draft is required.');
 const voucherId=text(draft.voucherId,'Purchase voucher ID',180),createdAt=Number(draft.createdAt);
 if(!Number.isFinite(createdAt)||createdAt<=0)throw Error('Purchase draft creation time is invalid.');
 if(!draft.header||typeof draft.header!=='object'||!Array.isArray(draft.lines)||draft.lines.length<2||draft.lines.length>MAX_LINES)throw Error('Purchase draft header and at least two lines are required.');
 const lines=draft.lines.map(line=>({id:text(line?.id,'Purchase line ID',180),productId:String(line?.productId??''),unit:String(line?.unit??''),factor:String(line?.factor??'1'),qty:String(line?.qty??''),cost:String(line?.cost??'')}));
 if(new Set(lines.map(x=>x.id)).size!==lines.length)throw Error('Purchase draft line IDs must remain unique.');
 const h=draft.header;
 return clone({voucherId,createdAt,header:{date:String(h.date??''),supplier:String(h.supplier??''),paymentTerms:String(h.paymentTerms??'immediate'),dueDate:String(h.dueDate??''),ref:String(h.ref??''),note:String(h.note??'')},lines,focusLineId:String(draft.focusLineId??''),pendingItemId:draft.pendingItemId?String(draft.pendingItemId):null,pendingItemAt:Number(draft.pendingItemAt)>0?Number(draft.pendingItemAt):null});
}
export function restorePurchaseDraftWithInventoryItem(draft,lineId,product){
 const restored=snapshotPurchaseDraft(draft),target=restored.lines.find(x=>x.id===String(lineId));
 if(!target)throw Error('The original Purchase line could not be found.');
 if(!product?.id||product.archivedAt)throw Error('The inventory item must exist and be active.');
 const unit=defaultPurchaseUnit(product);
 target.productId=String(product.id);target.unit=unit.unit;target.factor=String(unit.conversionFactor);restored.focusLineId=String(lineId);restored.pendingItemId=null;restored.pendingItemAt=null;return restored;
}

export function stablePurchaseStringify(value){
 const sort=v=>Array.isArray(v)?v.map(sort):v&&typeof v==='object'?Object.keys(v).sort().reduce((o,k)=>(o[k]=sort(v[k]),o),{}):v;
 return JSON.stringify(sort(value));
}
const stamp=x=>{const n=Number(x?.updatedAt||x?.editedAt||x?.createdAt||0);return Number.isFinite(n)?n:0};
export function mergePurchaseParentsById(local,remote,deleted={}){
 const map=new Map();
 [...(Array.isArray(local)?local:[]),...(Array.isArray(remote)?remote:[])].forEach(r=>{
  if(!r?.id)return;const k=String(r.id),old=map.get(k);
  if(!old||stamp(r)>stamp(old)||(stamp(r)===stamp(old)&&stablePurchaseStringify(r)>stablePurchaseStringify(old)))map.set(k,r);
 });
 return [...map.entries()].filter(([id,r])=>Number(deleted?.[id]||0)<=stamp(r)).sort(([a],[b])=>a.localeCompare(b)).map(([,r])=>clone(r));
}
