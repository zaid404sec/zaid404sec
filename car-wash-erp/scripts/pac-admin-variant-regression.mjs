import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
const root=process.cwd();
const read=async name=>readFile(path.join(root,name),'utf8');
const [pkg,capacitor,builder,html,cloud,auth,push,electron,adminSnippet]=await Promise.all([
 read('package.json').then(JSON.parse),read('capacitor.config.json').then(JSON.parse),read('electron-builder.yml'),
 read('index.html'),read('src/cloud-sync.js'),read('scripts/configure-android-auth-deeplink.mjs'),
 read('scripts/configure-push-build.mjs'),read('electron/main.cjs'),read('scripts/admin-centre-snippet.js.txt')
]);
assert.equal(pkg.name,'prime-auto-care-super-admin');
assert.equal(capacitor.appId,'com.primeautocare.superadmin');
assert.equal(capacitor.appName,'Prime Auto Care Super Admin');
assert.equal(capacitor.androidAuthScheme,'primeautocareadmin');
assert.match(builder,/^appId: com\.primeautocare\.superadmin/m);
assert.match(builder,/^productName: Prime Auto Care Super Admin/m);
assert.match(builder,/Prime-Auto-Care-Super-Admin-Setup-/);
assert.match(html,/let db=load\(\); let page='admin-centre';/);
assert.match(html,/data-page="admin-centre"/);
assert.match(html,/'admin-centre':adminCentre/);
assert.match(html,/uatx:adminUatx/,'UATX is routed only in the separate Admin build.');
assert.match(html,/runAdminUatxChecks/,'UATX route has a working diagnostic action.');
assert.match(html,/if\(page==='uatx'&&typeof runAdminUatxChecks==='function'\)/,'UATX action is wired when the Admin route opens.');
assert.match(html,/function adminCentre\(\)[\s\S]*?workspace\?\.role!=='owner'/);
assert.match(html,/data-action="admin-owner-login"/);
assert.match(html,/Only the verified Super Admin \/ Workspace Owner can open business records/);
assert.match(html,/if\(!workspace\|\|workspace\.role!=='owner'\)/);
assert.doesNotMatch(html,/Staff access is limited to Bookings\. Only the Owner can open business settings and records/,'Admin variant blocks the business app Member/Bookings bypass');
assert.match(html,/if\(a==='admin-owner-login'\)\{openOwnerLoginDialog\(\);return\}/);
for(const route of ['customers','crm','ai-marketing-crm','offers','bookings','services','inventory','purchases','expenses','staff','billing','invoices','reports','dashboard','settings','uatx'])assert.ok(html.includes("module('"+route+"'"),'Admin shortcut must point to shared module '+route);
assert.match(html,/sumMoney\(openInvoices/);
assert.match(html,/sumMoney\(payments/);
assert.match(cloud,/primeautocareadmin:\/\/auth-callback/);
assert.match(cloud,/REGISTERED_OWNER_EMAILS = new Set\(\[REGISTERED_OWNER_EMAIL\]\)/);
assert.match(cloud,/serverWorkspace\.role !== 'owner'/);
assert.doesNotMatch(cloud,/password\s*[:=]\s*['"][^'"]{4,}['"]/i);
assert.match(auth,/config\.androidAuthScheme/);
assert.match(auth,/const scheme = String\(config\.androidAuthScheme/);
assert.match(auth,/android:scheme="' \+ scheme \+ '"/);
assert.match(auth,/xml\.includes\('android:scheme="' \+ scheme \+ '"'\)/);
assert.match(auth,/handles ' \+ scheme \+ '\:\/\/auth-callback/);
assert.doesNotMatch(auth,/primeautocare28/,'Admin callback must not retain the Business application URI');
assert.match(push,/capacitor\.appId/);
assert.match(electron,/PrimeAutoCareSuperAdmin/);

const adminStart=html.indexOf('function adminCentre(){');
const adminEnd=html.indexOf('\n  function render(preserveScroll=true){',adminStart);
assert.ok(adminStart>=0&&adminEnd>adminStart,'Admin Control Centre renderer is present before page dispatch');
const adminSource=html.slice(adminStart,adminEnd).trim();
const makeAdminRenderer=new Function('db','window','pageHead','today','invoiceCancelledAsOf','invoiceDueAsOf','paymentIsVoidedAsOf','invoiceDateKey','sumMoney','invoiceRevenueAmount','INR','esc',adminSource+'; return adminCentre;');
const businessDate='2027-01-02';
const fixtureDb={
  invoices:[{id:'admin-invoice-1',date:businessDate,grandTotal:125,due:25,complimentary:false}],
  payments:[{id:'admin-payment-1',date:businessDate,amount:70}],
  customers:[{id:'admin-customer-1'}],
  vehicles:[{id:'admin-vehicle-1'}],
  purchases:[{id:'admin-purchase-1'}],
  staff:[{id:'admin-staff-1'}],
  products:[{id:'admin-stock-1'}]
};
const helpers={
  pageHead:(title)=>'<header><h2>'+title+'</h2></header>',
  today:()=>businessDate,
  invoiceCancelledAsOf:()=>false,
  invoiceDueAsOf:(invoice)=>invoice.due,
  paymentIsVoidedAsOf:()=>false,
  invoiceDateKey:(value)=>String(value||''),
  sumMoney:(items,select)=>items.reduce((total,item)=>total+Number(select(item)||0),0),
  invoiceRevenueAmount:(invoice)=>invoice.grandTotal,
  INR:(value)=>'INR '+Number(value||0).toFixed(2),
  esc:(value)=>String(value??'')
};
const guestWindow={WashDeskCloud:{getWorkspace:()=>({role:'member',business_name:'PAC Test'})}};
const guestRenderer=makeAdminRenderer(fixtureDb,guestWindow,...Object.values(helpers));
const guestHtml=guestRenderer();
assert.match(guestHtml,/Super Admin authentication required/,'non-Owner cannot render the Super Admin dashboard');
assert.equal(guestHtml.includes('SUPER ADMIN</span>'),false,'non-Owner does not receive the complete Admin control surface');
const ownerWindow={WashDeskCloud:{getWorkspace:()=>({role:'owner',business_name:'PAC Test'})}};
const ownerRenderer=makeAdminRenderer(fixtureDb,ownerWindow,...Object.values(helpers));
const ownerHtml=ownerRenderer();
assert.match(ownerHtml,/SUPER ADMIN/,'verified Owner receives the Super Admin control centre');
assert.ok(ownerHtml.includes('INR 125.00'),'sales KPI uses the fixture invoice total');
assert.ok(ownerHtml.includes('INR 70.00'),'collections KPI uses the fixture payment total');
assert.ok(ownerHtml.includes('INR 25.00'),'outstanding KPI uses the fixture invoice balance');
for(const route of ['customers','crm','ai-marketing-crm','offers','bookings','services','inventory','purchases','expenses','staff','billing','invoices','reports','dashboard','settings','uatx']){
  assert.ok(ownerHtml.includes('data-nav="'+route+'"'),'rendered Admin shortcut opens shared module '+route);
}

console.log('PASS: separate package ID, isolated local profile/auth scheme, one existing server-verified Owner, record-backed KPIs and links to shared business modules.');

assert.match(adminSnippet,/function adminUatx\(\)/,'UATX test-centre screen is implemented');
assert.match(adminSnippet,/async function runAdminUatxChecks\(\)/,'UATX read-only check action is implemented');
assert.match(adminSnippet,/getCustomerPaymentHistory\('__PAC_UATX_SCHEMA_PROBE__'\)/,'UATX verifies the customer-collection table using a read-only request');
assert.doesNotMatch(adminSnippet,/collectCustomerPayment\(|reverseCustomerPayment\(|syncNow\(/,'UATX diagnostics must not create financial or business writes');
const uatxStart=adminSnippet.indexOf('function adminUatx(){');
const uatxEnd=adminSnippet.indexOf('async function runAdminUatxChecks()',uatxStart);
assert.ok(uatxStart>=0&&uatxEnd>uatxStart,'UATX renderer source is complete');
const uatxSource=adminSnippet.slice(uatxStart,uatxEnd);
const makeUatxRenderer=new Function('window','pageHead','esc',uatxSource+'; return adminUatx;');
const ownerUatx=makeUatxRenderer(ownerWindow,(title)=>'<header><h2>'+title+'</h2></header>',String);
const memberUatx=makeUatxRenderer(guestWindow,(title)=>'<header><h2>'+title+'</h2></header>',String);
assert.match(ownerUatx(),/id="admin-uatx-run"/,'verified Owner sees the run-check control');
assert.match(ownerUatx(),/UATX rollout/,'Admin UATX screen reports pending rollout');
assert.doesNotMatch(memberUatx(),/id="admin-uatx-run"/,'non-Owner cannot run UATX checks');
console.log('PASS: Admin UATX route, Owner gate, run-check action, real read-only payment-schema probe and pending rollout state.');
