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
export function buildPurchaseStockMovementPlan(purchase,products=[]){
 if(!isVersion2Purchase(purchase))throw Error('Stock movement plans require a version-2 purchase voucher.');
 const lines=readPurchaseLines(purchase,products);
 return lines.map(line=>({id:line.stockMovementId,productId:line.productId,delta:line.baseQty,valueDelta:paiseToMoney(line.lineTotalPaise),reason:'purchase',sourceId:String(purchase.id)}));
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
