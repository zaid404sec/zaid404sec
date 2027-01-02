import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
const root=process.cwd();
const read=async name=>readFile(path.join(root,name),'utf8');
const [pkg,capacitor,builder,html,cloud,auth,push,electron]=await Promise.all([
 read('package.json').then(JSON.parse),read('capacitor.config.json').then(JSON.parse),read('electron-builder.yml'),
 read('index.html'),read('src/cloud-sync.js'),read('scripts/configure-android-auth-deeplink.mjs'),
 read('scripts/configure-push-build.mjs'),read('electron/main.cjs')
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
assert.match(html,/function adminCentre\(\)[\s\S]*?workspace\?\.role!=='owner'/);
assert.match(html,/data-action="admin-owner-login"/);
assert.match(html,/if\(a==='admin-owner-login'\)\{openOwnerLoginDialog\(\);return\}/);
for(const route of ['customers','crm','ai-marketing-crm','offers','bookings','services','inventory','purchases','expenses','staff','billing','invoices','reports','dashboard','settings'])assert.ok(html.includes("module('"+route+"'"),'Admin shortcut must point to shared module '+route);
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
console.log('PASS: separate package ID, isolated local profile/auth scheme, one existing server-verified Owner, record-backed KPIs and links to shared business modules.');
