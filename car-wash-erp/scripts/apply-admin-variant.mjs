import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
const root=process.cwd();
const read=async p=>readFile(path.join(root,p),'utf8');
const write=async(p,s)=>writeFile(path.join(root,p),s,'utf8');
const replaceOnce=(source,oldValue,newValue,label)=>{
 const first=source.indexOf(oldValue);
 if(first<0||source.indexOf(oldValue,first+oldValue.length)>=0)throw new Error('Expected exactly one '+label+' insertion point.');
 return source.slice(0,first)+newValue+source.slice(first+oldValue.length);
};
const pkg=JSON.parse(await read('package.json'));
pkg.name='prime-auto-care-super-admin';
pkg.description='Prime Auto Care Super Admin — separate Owner control application';
await write('package.json',JSON.stringify(pkg,null,2)+'\n');
const lock=JSON.parse(await read('package-lock.json'));
lock.name=pkg.name;
if(lock.packages&&lock.packages[''])lock.packages[''].name=pkg.name;
await write('package-lock.json',JSON.stringify(lock,null,2)+'\n');
const cap=JSON.parse(await read('capacitor.config.json'));
cap.appId='com.primeautocare.superadmin';
cap.appName='Prime Auto Care Super Admin';
cap.androidAuthScheme='primeautocareadmin';
await write('capacitor.config.json',JSON.stringify(cap,null,2)+'\n');
let builder=await read('electron-builder.yml');
builder=builder.replace(/^appId:.*$/m,'appId: com.primeautocare.superadmin')
 .replace(/^productName:.*$/m,'productName: Prime Auto Care Super Admin')
 .replace('Prime-Auto-Care-Setup-\${version}-\${arch}.\${ext}','Prime-Auto-Care-Super-Admin-Setup-\${version}-\${arch}.\${ext}');
await write('electron-builder.yml',builder);
let main=await read('electron/main.cjs');
main=main.replace("path.join(app.getPath('appData'), 'WashDesk')","path.join(app.getPath('appData'), 'PrimeAutoCareSuperAdmin')")
 .replace("title: 'Prime Auto Care — Business Manager'","title: 'Prime Auto Care — Super Admin'");
await write('electron/main.cjs',main);
let cloud=await read('src/cloud-sync.js');
cloud=cloud.replaceAll('primeautocare28://auth-callback','primeautocareadmin://auth-callback')
 .replaceAll('primeautocare28:','primeautocareadmin:');
if(cloud.includes('primeautocare28:'))throw new Error('Admin auth scheme was not isolated.');
await write('src/cloud-sync.js',cloud);
await write('scripts/configure-android-auth-deeplink.mjs',await read('scripts/admin-auth-deeplink.mjs.txt'));
let push=await read('scripts/configure-push-build.mjs');
push=push.replace("import { writeFile } from 'node:fs/promises';","import { readFile, writeFile } from 'node:fs/promises';");
push=replaceOnce(push,"const encoded = String(process.env.FIREBASE_GOOGLE_SERVICES_JSON_BASE64 || '').trim();",
 "const encoded = String(process.env.FIREBASE_GOOGLE_SERVICES_JSON_BASE64 || '').trim();\nconst capacitor = JSON.parse(await readFile(new URL('../capacitor.config.json', import.meta.url), 'utf8'));\nconst expectedPackage = String(capacitor.appId || '');\nif (!expectedPackage) throw new Error('Capacitor appId is missing; cannot validate Firebase package.');",'Firebase package config');
push=push.replace("const expectedPackage = 'com.washdesk.carwash.v53';",'');
await write('scripts/configure-push-build.mjs',push);
let html=await read('index.html');
html=html.replace(/<title>[^<]*<\/title>/i,'<title>Prime Auto Care Super Admin</title>');
html=replaceOnce(html,"let db=load(); let page='dashboard';","let db=load(); let page='admin-centre';",'initial page');
let webManifest=JSON.parse(await read('manifest.webmanifest'));
webManifest.name='Prime Auto Care Super Admin';
webManifest.short_name='PAC Admin';
await write('manifest.webmanifest',JSON.stringify(webManifest,null,2)+'\n');
html=html.replace('This computer is currently in the Bookings workspace.','This Admin app is awaiting verification of the registered Super Admin / Owner account.');
html=replaceOnce(html,'      <button data-page="dashboard" class="active">','      <button data-page="admin-centre" class="active"><span class="ico">◆</span>Super Admin Centre</button>\n      <button data-page="dashboard">','Admin nav');
html=html.replace('<h1 id="top-title">Dashboard</h1>','<h1 id="top-title">Super Admin Centre</h1>');
html=replaceOnce(html,'const map={dashboard:dashboard',"const map={'admin-centre':adminCentre,dashboard:dashboard",'page renderer');
html=replaceOnce(html,"({dashboard:'Dashboard',billing:","({'admin-centre':'Super Admin Centre',dashboard:'Dashboard',",'page title');
html=replaceOnce(html,"({dashboard:'Your business at a glance'","({'admin-centre':'Secure Super Admin Control Centre','dashboard':'Your business at a glance'",'page subtitle');
html=replaceOnce(html,"if(a==='retry-page'){render(false);return}","if(a==='admin-owner-login'){openOwnerLoginDialog();return}else if(a==='retry-page'){render(false);return}",'Owner login action');
html=replaceOnce(html,"if(form.closest('#modal-body')){closeModal();setPage('dashboard');}","if(form.closest('#modal-body')){closeModal();setPage('admin-centre');}",'post-login route');

const oldMemberGate="if(workspace?.role==='member'&&p!=='bookings'){notify('Staff access is limited to Bookings. Only the Owner can open business settings and records.');p='bookings';}";
const newOwnerGate="if(workspace?.role!=='owner'&&p!=='admin-centre'){notify('Only the verified Super Admin / Workspace Owner can open business records.');p='admin-centre';}";
html=replaceOnce(html,oldMemberGate,newOwnerGate,'Admin-only route authorization');
const oldRoleNav="    if(!workspace)return false;\n    const owner=workspace.role==='owner';\n    document.querySelectorAll('#nav button[data-page]').forEach(button=>{\n      button.style.display=owner||button.dataset.page==='bookings'?'':'none';\n    });\n    if(!owner&&page!=='bookings')page='bookings';\n    return true;";
const newRoleNav="    if(!workspace||workspace.role!=='owner'){\n      document.querySelectorAll('#nav button[data-page]').forEach(button=>{button.style.display=button.dataset.page==='admin-centre'?'':'none';});\n      if(page!=='admin-centre')page='admin-centre';\n      return false;\n    }\n    document.querySelectorAll('#nav button[data-page]').forEach(button=>{button.style.display='';});\n    return true;";
html=replaceOnce(html,oldRoleNav,newRoleNav,'Admin-only navigation visibility');

const snippet=await read('scripts/admin-centre-snippet.js.txt');
html=replaceOnce(html,'  function render(preserveScroll=true){',snippet+'\n  function render(preserveScroll=true){','Admin Control Centre renderer');
for(const expected of ["let db=load(); let page='admin-centre';","data-page=\"admin-centre\"","'admin-centre':adminCentre","data-action=\"admin-owner-login\"","setPage('admin-centre')"])if(!html.includes(expected))throw new Error('Admin output missing: '+expected);
await write('index.html',html);
await write('pac-app-uiux.css',(await read('pac-app-uiux.css'))+'\n'+await read('scripts/admin-centre.css.txt'));
console.log('Generated separate Super Admin identity and shared-workspace Control Centre.');
