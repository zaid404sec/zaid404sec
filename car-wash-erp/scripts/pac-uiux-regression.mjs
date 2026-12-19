import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const must=(ok,message)=>{if(!ok)throw new Error(message)};
const app=read('index.html');
const site=read('website/index.html');
const booking=read('website/booking/index.html');
const builder=read('electron-builder.yml');
const workflow=read('../.github/workflows/build-installers.yml');
const pages=['dashboard','billing','invoices','bookings','customers','crm','services','inventory','purchases','expenses','staff','reports','assistant','google-reviews','offers','settings'];
for(const page of pages)must(app.includes('data-page="'+page+'"'),'Existing navigation item missing: '+page);
for(const file of ['pac-app-uiux.css','pac-platform.js','additional-work.bundle.js']){
 must(fs.existsSync(path.join(root,file)),'Missing app UI asset: '+file);
 must(app.includes('./'+file),'App shell does not load: '+file);
 must(builder.includes('- '+file),'Electron package allow-list omits: '+file);
 must(workflow.includes(file),'Android asset copy omits: '+file);
}
must(app.includes('function saveBill()')&&app.includes('data-action="save-bill"'),'Save Invoice control or handler missing');
must(app.includes('<script src="./additional-work.bundle.js"></script>'),'App shell does not load the Additional Work helper before its invoice save handler');
must(app.includes("typeof helper?.isWashEligible!=='function'")&&app.includes('saving this invoice without applying a loyalty reward'),'Missing loyalty helper must not crash or block normal invoice saving');
must(builder.includes('additional-work.bundle.js')&&workflow.includes('additional-work.bundle.js'),'Android and Windows installer manifests must both include the Additional Work helper bundle');
must(fs.readFileSync(path.join(root,'additional-work.bundle.js'),'utf8').includes('PrimeAutoCareAdditionalWork'),'Generated Additional Work bundle does not expose the expected browser global');
must(fs.readFileSync(path.join(root,'additional-work.bundle.js'),'utf8').includes('isWashEligible'),'Generated Additional Work bundle is missing the loyalty eligibility function');

const billWireStart=app.indexOf('function wirePage(){');
const billWireEnd=app.indexOf('if(page===\'staff\')',billWireStart);
const billWire=app.slice(billWireStart,billWireEnd);
must(billWire.includes('button[data-action="save-bill"]'),'Save Invoice button is not selected directly inside billing render setup');
must(billWire.includes("saveBillButton.addEventListener('click',async event=>"),'Save Invoice has no direct per-render click handler');
must(billWire.includes('event.stopPropagation()')&&billWire.includes('await saveBill()'),'Direct Save Invoice handler must prevent duplicate delegated clicks and await the save result');
must(app.includes('id="bill-save-feedback"')&&app.includes('role="status"')&&app.includes('aria-live="polite"'),'Persistent accessible invoice save feedback panel missing');
must(app.includes('function billSaveReject(')&&app.includes('function billSaveButtonBusy('),'Invoice save validation feedback or button state helper missing');
must(app.includes("billSaveFeedback(error?.message||'The invoice could not be saved. Check the data and retry.','error')"),'Invoice save errors are not surfaced in the bill page');

must(app.includes("a==='save-bill'"),'Save Invoice click dispatcher missing');
must(app.includes('function calcLines(')&&app.includes('function updateBillSummary('),'Invoice calculation and live summary missing');
must(app.includes('syncInvoicePayload'),'Atomic cloud invoice commit integration missing');
must(app.includes('function openDashboardDrilldown(')&&app.includes('function openDashboardCustomerOutstanding('),'Dashboard drill-down handlers missing');
must(app.includes('data-dashboard-stat')&&app.includes('data-dashboard-customer-due'),'Dashboard drill-down controls missing');
must(app.includes('function saveInvoicePdf('),'Invoice PDF flow missing');
must(site.includes('./pac-public-uiux.css')&&site.includes('./pac-3d-scene.js'),'Public site style/3D scene missing');
must(booking.includes('../pac-booking-uiux.css'),'Booking UI style missing');
for(const endpoint of ['public-config','availability','create-public'])must(booking.includes(endpoint),'Live booking API endpoint missing: '+endpoint);
must(booking.includes('formSubmitting')&&/PENDING until Prime Auto Care confirms/i.test(booking),'Booking duplicate guard/Pending confirmation missing');
console.log('PASS: all original navigation routes, Save Invoice, calculations, dashboard drill-downs, PDF, public 3D and booking API protections remain in source.');
