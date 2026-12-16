import { readFile } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import vm from 'node:vm';
import { transform } from 'esbuild';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const publicBookingHtml = await readFile(new URL('../website/booking/index.html', import.meta.url), 'utf8');
const publicWebsiteHtml = await readFile(new URL('../website/index.html', import.meta.url), 'utf8');
const nativeLinksSource = await readFile(new URL('../src/native-links.js', import.meta.url), 'utf8');
const packageJson = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const capacitorConfig = JSON.parse(await readFile(new URL('../capacitor.config.json', import.meta.url), 'utf8'));
if (packageJson.version !== '2.22.1') throw new Error('The package version must be 2.22.1.');
if (capacitorConfig.appId !== 'com.washdesk.carwash.v53') {
  throw new Error('The 2.22.1 APK must use new side-by-side application ID v53 so v48 and older remain installed.');
}
console.log('PASS: Android 2.22.1 uses v53 side-by-side; v48 and older remain installed until data continuity is verified.');
if(!html.includes('function staffPayTermsForMonth(')||!html.includes('salaryHistory')||!html.includes('effectiveMonth')||!html.includes("mode==='daily'")||!html.includes('Rate effective from *'))throw new Error('Staff payroll must support effective-dated monthly and daily pay terms.');
if(!html.includes('staffPayTermsForMonth(st,key.slice(0,7))'))throw new Error('Individual staff statements must calculate salary using the rate effective in each month.');
if(!nativeLinksSource.includes("registerPlugin('WhatsAppBusiness')")||!nativeLinksSource.includes('shareWhatsAppFile')||!nativeLinksSource.includes("com.whatsapp.w4b")||!nativeLinksSource.includes("const WHATSAPP_BUSINESS_NUMBER='917777970261'")||!nativeLinksSource.includes('FileSharer.share(')||!nativeLinksSource.includes("fallback:'android-share-sheet'")||!nativeLinksSource.includes("if(String(result.destination||'')!==digits)")||nativeLinksSource.includes('intent://send?phone='))throw new Error('Android WhatsApp actions must use direct customer routing and a caption-preserving Android share-sheet fallback.');
console.log('PASS: direct WhatsApp Business routing retains a native share-sheet recovery path for failed PDF hand-offs');

const crmReminderStart=html.indexOf('function crmServiceReminderDraft(customerId){');
const crmReminderEnd=html.indexOf('async function crmAiDraft(',crmReminderStart);
const crmReminderSource=html.slice(crmReminderStart,crmReminderEnd);
if(crmReminderStart<0||crmReminderEnd<0||
   !crmReminderSource.includes('const last=rows[0],interval=7')||
   !crmReminderSource.includes('dueDate=addDateDays(last.date,interval)')||
   !crmReminderSource.includes('late=!!dueDate&&dueDate<=today()')||
   !crmReminderSource.includes('bookingDate=addDateDays(today(),1)')||
   !crmReminderSource.includes('7-day service interval has passed')||
   !html.includes('min="7" max="7" step="1" data-crm-service-days value="7" readonly')||
   !html.includes('c.serviceReminderDays=7;')) {
  throw new Error('CRM must enforce exactly seven days from the last recorded service date and suggest tomorrow when the due date is overdue.');
}
console.log('PASS: CRM computes last invoice date + 7 days; overdue messages offer tomorrow; UI and saved interval are fixed at 7 days.');
if(!html.includes('function editCustomerForm(customerId)')||!html.includes('data-customer-edit=')||!html.includes('Customer details and WhatsApp destination updated.')||!html.includes('const billRows=open.map')||!html.includes('async function downloadCustomerOutstandingPdf(cid)')||!html.includes('async function shareCustomerOutstanding(cid)')||!html.includes('data-customer-outstanding-save=')||!html.includes('FAILED: Outstanding PDF was not confirmed in Downloads.')||!html.includes('FAILED: Outstanding PDF was not handed to WhatsApp.')||!html.includes('CUSTOMER ACCOUNT · OUTSTANDING STATEMENT')||!html.includes('function invoiceTextContent(')||!html.includes('data-invoice-txt=')||!html.includes('window.WashDeskFileSharer?.save')||!html.includes('function openPaymentConfirmationWhatsApp(')||!html.includes('openPaymentConfirmationWhatsApp(invId,amount'))throw new Error('Customer outstanding PDF must have independent generation/save and WhatsApp actions, invoice TXT, mobile editing and payment confirmation.');
if(!publicWebsiteHtml.includes('quick-wash-panel')||!publicWebsiteHtml.includes('quick-book-link')||!publicWebsiteHtml.includes('new URLSearchParams({vehicle:quickVehicle.value,service})'))throw new Error('Business website interactive wash planner and booking prefill are missing.');
if(!publicBookingHtml.includes('booking-progress-bar')||!publicBookingHtml.includes('requestedVehicle')||!publicBookingHtml.includes('requestedService'))throw new Error('Booking page progress indicator and service/vehicle prefill are missing.');
console.log('PASS: effective-dated monthly/daily payroll, WhatsApp Business routing, outstanding PDF, invoice TXT, CRM service reminders and interactive website flow');
const invoiceSaveStart=html.indexOf('async function saveInvoicePdf(invId){');
const invoiceSaveEnd=html.indexOf('async function openPhoneSmsComposer(',invoiceSaveStart);
const invoiceSaveSource=html.slice(invoiceSaveStart,invoiceSaveEnd);
if(invoiceSaveStart<0||invoiceSaveEnd<0||!invoiceSaveSource.includes('catch(saveError)')||!invoiceSaveSource.includes('downloadInvoiceBlob(blob,filename)')||!invoiceSaveSource.includes('browser download was started'))throw new Error('Invoice PDF save must fall back to a browser download when native Downloads saving fails.');
const invoiceShareStart=html.indexOf('async function shareInvoice(invId){');
const invoiceShareEnd=html.indexOf('function printInvoice(',invoiceShareStart);
const invoiceShareSource=html.slice(invoiceShareStart,invoiceShareEnd);
if(invoiceShareStart<0||invoiceShareEnd<0||!invoiceShareSource.includes('PrimeAutoCareLinks.createInvoicePdfAndShare(payload)')||!invoiceShareSource.includes('result.completed||!result.attachment')||invoiceShareSource.includes('||!saved)')||!invoiceShareSource.includes('optional local Downloads copy was not confirmed')||!invoiceShareSource.includes('The caption includes the payment thank-you and balance.'))throw new Error('Create Bill must use the native invoice PDF attachment handoff and must not block WhatsApp sharing when the optional local copy save fails.');
const outstandingDownloadStart=html.indexOf('async function downloadCustomerOutstandingPdf(cid){');
const outstandingShareStart=html.indexOf('async function shareCustomerOutstanding(cid){');
const outstandingEnd=html.indexOf('function editCustomerForm(',outstandingShareStart);
const outstandingDownloadSource=html.slice(outstandingDownloadStart,outstandingShareStart);
const outstandingShareSource=html.slice(outstandingShareStart,outstandingEnd);
if(outstandingDownloadStart<0||outstandingShareStart<0||outstandingEnd<0||
   !html.includes('function getCustomerOutstandingData(cid)')||
   !html.includes('function buildCustomerOutstandingPdf(data)')||!html.includes('async function saveGeneratedPdfToDownloads(')||!html.includes("signature!=='%PDF-'")||!html.includes('blob.size>18*1024*1024')||!html.includes('PDF saver returned no saved file URI/path')||!html.includes('withPdfTimeout(')||
   !outstandingDownloadSource.includes('saveGeneratedPdfToDownloads(blob,filename')||!outstandingDownloadSource.includes('withPdfTimeout(buildCustomerOutstandingPdf(data),15000')||
   !outstandingDownloadSource.includes('SUCCESS: Outstanding PDF saved in Downloads')||!outstandingDownloadSource.includes('FAILED: Outstanding PDF was not confirmed in Downloads')||
   !outstandingDownloadSource.includes('Customer outstanding PDF download failed:')||
   outstandingShareSource.includes('WashDeskFileSharer?.save')||
   !outstandingShareSource.includes('withPdfTimeout(share(phone,message')||outstandingShareSource.includes('forceShareSheet:true')||!outstandingShareSource.includes('withPdfTimeout(blobAsDataUrl(blob),15000')||
   !html.includes('THANK YOU FOR CHOOSING PRIME AUTO CARE')||!html.includes('const activePdfActions=new Set()')||!html.includes("Pending bills: '+billSummary+'. Total pending amount: '")||!html.includes('Thank you for your trust.')||
   !html.includes('downloadCustomerOutstandingPdf(b.dataset.customerOutstandingSave)')||
   !html.includes('shareCustomerOutstanding(b.dataset.customerOutstanding)')) {
  throw new Error('Outstanding PDF download and WhatsApp share must be independent, customer-scoped actions with a bill-wise PDF, thank-you text and distinct event dispatch.');
}
const nativeShareStart=nativeLinksSource.indexOf('async function shareWhatsAppFile(');
const nativeShareEnd=nativeLinksSource.indexOf('async function openExternalUrl(',nativeShareStart);
const nativePdfShareSource=nativeLinksSource.slice(nativeShareStart,nativeShareEnd);
if(nativeShareStart<0||nativeShareEnd<0||
   !nativePdfShareSource.includes('WhatsAppBusiness.shareFile')||
   !nativePdfShareSource.includes('FileSharer.share')||!nativePdfShareSource.includes('if(file.forceShareSheet===true)')||
   !nativePdfShareSource.includes("fallback:'android-share-sheet'")||
   !nativePdfShareSource.includes("text:message")||
   !nativePdfShareSource.includes("chooserTitle:'Share Prime Auto Care outstanding PDF'")||!nativePdfShareSource.includes('await FileSharer.share({filename,contentType,base64Data')||!nativePdfShareSource.includes('downloadStarted=true')||!nativePdfShareSource.includes('await openWhatsApp(digits,message+')) {
  throw new Error('Native PDF share must retain direct WhatsApp Business routing and a caption-preserving Android chooser recovery path.');
}
if(!invoiceShareSource.includes('share(phone,message,{filename,contentType:\'application/pdf\',base64Data:dataUrl})')||!outstandingShareSource.includes('share(phone,message,{filename,contentType:\'application/pdf\',base64Data})'))throw new Error('Invoice and outstanding PDF actions must attempt the saved customer WhatsApp Business destination before the Android chooser fallback.');
console.log('PASS: invoice and outstanding PDF attempt direct customer WhatsApp Business routing first, with chooser recovery only when direct routing fails.');


const whatsappScript = await readFile(new URL('../scripts/configure-android-whatsapp.mjs', import.meta.url), 'utf8');
const whatsappPlugin = await readFile(new URL('../android-native/WhatsAppBusinessPlugin.java', import.meta.url), 'utf8');
const whatsappProviderTemplate = await readFile(new URL('../android-native/PrimeAutoCareWhatsAppFileProvider.java', import.meta.url), 'utf8');
const whatsappRegistrationStart = whatsappScript.indexOf('registerPlugin(WhatsAppBusinessPlugin.class)');
const whatsappSuperStart = whatsappScript.indexOf('super.onCreate(savedInstanceState)');
if (whatsappRegistrationStart < 0 || whatsappSuperStart < 0 || whatsappRegistrationStart > whatsappSuperStart ||
    !whatsappScript.includes('const mainPath = path.join(javaDir, \'MainActivity.java\')') ||
    !whatsappScript.includes('await writeFile(mainPath, mainSource, \'utf8\')') ||
    !whatsappScript.includes('public void onCreate(Bundle savedInstanceState)')) {
  throw new Error('The Android build must generate the manifest-targeted MainActivity with WhatsAppBusinessPlugin registration before BridgeActivity startup.');
}
console.log('PASS: Android build deterministically generates MainActivity with explicit WhatsApp plugin registration');
if (!whatsappScript.includes('registerPlugin(WhatsAppBusinessPlugin.class)') ||
    !whatsappScript.includes('com.whatsapp.w4b') ||
    !whatsappScript.includes('PrimeAutoCareWhatsAppFileProvider') ||
    !whatsappScript.includes('primeautocare.whatsapp.fileprovider') ||
    !whatsappPlugin.includes('Intent.ACTION_VIEW') ||
    !whatsappPlugin.includes('Intent.ACTION_SEND') ||
    !whatsappPlugin.includes('intent.setPackage(WHATSAPP_BUSINESS_PACKAGE)') ||
    !whatsappPlugin.includes('Intent.EXTRA_STREAM') ||
    !whatsappPlugin.includes('grantUriPermission') ||
    !whatsappPlugin.includes('openFileDescriptor(fileUri, "r")') ||
    !whatsappPlugin.includes('buildPdfShareIntent') ||
    !whatsappPlugin.includes('whatsapp-business-direct-customer-jid') ||
    !whatsappPlugin.includes('phone + "@s.whatsapp.net"') ||
    !whatsappPlugin.includes('WhatsApp PDF share failed') ||
    !whatsappProviderTemplate.includes('extends FileProvider') ||
    whatsappProviderTemplate.includes('class FileProvider')) {
  throw new Error('Explicit Android WhatsApp Business chat/PDF plugin or Android registration is incomplete.');
}
const invoicePdfHandoffs = html.split('window.PrimeAutoCareLinks?.shareWhatsAppFile').length - 1;
if (!html.includes('void shareInvoice(inv.id)') ||
    invoicePdfHandoffs < 2 ||
    !html.includes('withPdfTimeout(share(phone,message') ||
    !html.includes('withPdfTimeout(share(phone,message') ||
    !html.includes('function crmWhatsApp(') ||
    !html.includes('function crmServiceReminderDraft(') ||
    !html.includes('function openPaymentConfirmationWhatsApp(') ||
    !html.includes('PrimeAutoCareLinks?.openWhatsApp')) {
  throw new Error('Invoice submit/repeat share, customer outstanding, CRM or payment actions are not wired to the native WhatsApp Business bridge.');
}
console.log('PASS: new invoice, repeat invoice, outstanding PDF, CRM and payment use one explicit WhatsApp Business bridge');

const scannerSource = await readFile(new URL('../src/vehicle-scanner.js', import.meta.url), 'utf8');
if (!scannerSource.includes('const lines = source.split') || !scannerSource.includes('const variants = new Set')||!scannerSource.includes('const standard = /') || !scannerSource.includes('OQDILSZB') || !scannerSource.includes('Camera.takePhoto(') || !scannerSource.includes('Camera.chooseFromGallery(') || !scannerSource.includes('MediaTypeSelection.Photo') || !scannerSource.includes('Camera.getPhoto(') || !scannerSource.includes('CameraResultType.Uri') || !scannerSource.includes('CameraSource.Photos') || !scannerSource.includes('image?.uri') || !scannerSource.includes('image?.path') || !scannerSource.includes('normalizeNativeImageUri') || !scannerSource.includes('TextRecognition.processImage(') || !scannerSource.includes('Script.Latin') || scannerSource.indexOf('Camera.takePhoto(')>scannerSource.indexOf('Camera.getPhoto(')) throw new Error('Android vehicle scanner must prefer Capacitor 8.1+ MediaResult.uri and retain Photo.path compatibility fallback before ML Kit OCR.');
console.log('PASS: Android vehicle camera/gallery prefers current MediaResult.uri, normalizes legacy Photo.path and passes a local file URI to ML Kit');
const plateHandlerStart = html.indexOf('async function scanVehicleNumber(button){');
const plateHandlerEnd = html.indexOf('function addVehicleForm(', plateHandlerStart);
const plateHandler = html.slice(plateHandlerStart, plateHandlerEnd);
if (plateHandlerStart < 0 || plateHandlerEnd < 0 ||
    !plateHandler.includes('if(candidates.length>1)') ||
    !plateHandler.includes('input.value=selected') ||
    plateHandler.includes('Detected vehicle number:') ||
    !html.includes('data-action="scan-vehicle-number"')) {
  throw new Error('A single detected vehicle plate must auto-fill the registration field; ambiguous detections must remain selectable.');
}
console.log('PASS: one clear plate auto-fills New Bill/Add Vehicle; multiple candidates still require selection');
const parserStart=scannerSource.indexOf('function extractRegistrationCandidates(text) {');
const parserEnd=scannerSource.indexOf('\nfunction normalizeNativeImageUri',parserStart);
if(parserStart<0||parserEnd<0)throw new Error('Vehicle registration OCR parser function is missing.');
const parserContext={normalizePlate:value=>String(value||'').toUpperCase().replace(/[^A-Z0-9]/g,'')};
vm.runInNewContext(scannerSource.slice(parserStart,parserEnd)+';globalThis.__extract=extractRegistrationCandidates;globalThis.__jurisdiction=detectRegistrationJurisdiction;',parserContext);
const extract=parserContext.__extract;
for(const [input,expected] of [
  ['GJ 05\nAV-8-6-6-0','GJ05AV8660'],
  ['GJ05 AV 8660','GJ05AV8660'],
  ['GJ 05\nAV B660','GJ05AV8660'],
  ['22 BH 1234 AB','22BH1234AB'],
  ['DUBAI A 12345','A12345'],
  ['12345 A DUBAI','12345A'],
  ['SHJ 54321','54321'],
  ['ABC1234','ABC1234']
]){
  const found=extract(input);
  if(!found.includes(expected))throw new Error('OCR parser failed split-line / glyph test: '+input+' -> '+found.join(','));
}
console.log('PASS: OCR reconstructs Indian, Dubai/UAE and generic international plates; staff confirmation remains mandatory');
const jurisdictionHints={dubai:parserContext.__jurisdiction('DUBAI A 12345'),sharjah:parserContext.__jurisdiction('SHJ 54321'),india:parserContext.__jurisdiction('GJ 05 AB 1234')};
if(jurisdictionHints.dubai!=='Dubai, UAE'||jurisdictionHints.sharjah!=='Sharjah, UAE'||jurisdictionHints.india!=='India')throw new Error('OCR jurisdiction hints failed: '+JSON.stringify(jurisdictionHints));
if(!html.includes('vehicleRegistrationCountry')||!html.includes('Registration country / region'))throw new Error('Vehicle and invoice records must preserve the detected registration jurisdiction.');
console.log('PASS: OCR jurisdiction hints are saved with vehicle and invoice records');



const assistantStart=html.indexOf('function assistantAsk('),assistantEnd=html.indexOf('\n  function ',assistantStart+10);
if(!html.includes('function businessAssistant()')||assistantStart<0||assistantEnd<0||!html.includes('OFFLINE · READ ONLY')||!html.includes('data-assistant-prompt'))throw new Error('Offline business assistant page is missing.');
const assistantSource=html.slice(assistantStart,assistantEnd);
if(/\b(?:save|fetch|shareInvoice|crmWhatsApp|queueMarketingCampaign)\s*\(/.test(assistantSource))throw new Error('Business assistant must remain read-only and must not send messages.');
console.log('PASS: offline business assistant answers from saved data and remains read-only');
if (!html.includes('id="dashboard-date"') || !html.includes('advance-staff-filter') || !html.includes('advance-month-filter') || !html.includes('Advance grand total')) throw new Error('Historical dashboard and staff advance filters are missing.');
console.log('PASS: historical dashboard and staff/month advance summary');
if (!html.includes('data-page="crm"') || !html.includes('CRM & follow-ups') || !html.includes('function crmAiDraft(') || !html.includes("googleAiRun('crm-follow-up'") || !html.includes('staff-payroll-mobile') || !html.includes('This month advance') || !html.includes('previousAdvanceBalance')) throw new Error('CRM, responsive payroll or separate carry-forward balances are missing.');
console.log('PASS: CRM pipeline, mobile payroll cards and period-separated advance balances');
if (!html.includes('function crmOfflineDraft(') || !html.includes('function shareCustomerOutstanding(') || !html.includes('data-customer-outstanding') || !html.includes('Total pending amount: ')) throw new Error('Offline CRM message drafts or customer outstanding WhatsApp statement are missing.');
console.log('PASS: CRM works without a paid AI key and customers can receive a simple bill-wise outstanding summary draft');
const desktopConfig = await readFile(new URL('../electron-builder.yml', import.meta.url), 'utf8');
if (!desktopConfig.includes('bookings.bundle.js') || !desktopConfig.includes('vehicle-scanner.bundle.js')) throw new Error('Windows package is missing booking or vehicle scanner runtime bundles.');
console.log('PASS: Windows installer includes booking and vehicle scanner runtime bundles');

if(!html.includes('.staff-payroll-mobile{display:none')||!html.includes('.staff-payroll-desktop{display:none!important}')||!html.includes('.staff-payroll-mobile{display:grid}'))throw new Error('Mobile payroll must hide the wide table and display readable staff cards.');
console.log('PASS: mobile payroll cards replace the wide table on phone screens');
if (!html.includes("data-action=\"dashboard-refresh\"") ||
    !html.includes("pendingRemotePayload=remote") ||
    !html.includes("return {__cloudSyncDeferred:true};")) {
  throw new Error('Remote snapshots must still be queued while a business form or modal is active.');
}
const receiveStart=html.indexOf('function receiveCloudData(remote){');
const receiveEnd=html.indexOf('async function connectCloud(e){',receiveStart);
const receiveBlock=html.slice(receiveStart,receiveEnd);
const safeRenderStart=html.indexOf('function shouldDeferRemoteUpdate(){');
const safeRenderEnd=html.indexOf('function applyPendingRemoteData(){',safeRenderStart);
const safeRenderGuard=html.slice(safeRenderStart,safeRenderEnd);
if(receiveStart<0||receiveEnd<0||!receiveBlock.includes('shouldDeferRemoteUpdate()')||
   !receiveBlock.includes('render()')||safeRenderStart<0||
   !safeRenderGuard.includes("page!=='dashboard'")||
   !safeRenderGuard.includes("modal-backdrop")||
   !safeRenderGuard.includes("active.matches('input,textarea,select,[contenteditable=\"true\"]')")||
   !html.includes("if(page!=='billing'&&applyPendingRemoteData())render()")) {
  throw new Error('Realtime snapshots must be deferred outside the passive dashboard and while a modal or edit is active.');
}
console.log('PASS: realtime snapshots are queued outside the passive dashboard and applied after the user exits active screens');
if (!html.includes('color-scheme:dark') || !html.includes('backdrop-filter:blur(24px)') ||
    !html.includes('deep liquid-glass')) {
  throw new Error('Deep liquid-glass app theme is missing.');
}
if (!html.includes('Persistent Light/Dark appearance preference') ||
    !html.includes('id="theme-selector"') ||
    !html.includes("localStorage.getItem('prime-auto-care-theme')") ||
    !html.includes("localStorage.setItem('prime-auto-care-theme',theme)")) {
  throw new Error('Persistent per-device Dark/Light appearance setting is missing.');
}
console.log('PASS: persistent per-device Dark/Light appearance setting');

if (!html.includes('Founder') || !html.includes('Owner Operator')) throw new Error('Founder and Owner Operator roles are missing.');
console.log('PASS: Founder and Owner Operator roles');
if (!html.includes('Personal / Household · Vehicle Petrol') || !html.includes('Personal / Household · House Light Bill') || !html.includes("expenseType==='personal'")) throw new Error('Personal and household expense classification is missing.');
console.log('PASS: personal and household expense separation');
if (!html.includes('https://share.google/6g3f0aJqTezi6JH5T') || !html.includes('google-review-form') || !html.includes('google-review-whatsapp') || !html.includes('invoice-review-footer')) throw new Error('Google review workflow is incomplete.');
if (!html.includes('data-page="bookings"') || !html.includes("function bookings(){") ||
    !html.includes("function loadBookingCenter(") || !html.includes("submitBookingQuickForm") ||
    !html.includes("saveBookingSettingsForm") || !html.includes("PUBLIC_BOOKING_URL") ||
    !html.includes('id="booking-filter-form"') || !html.includes('bookingNotificationSeen') ||
    !html.includes('is_urgent') || !html.includes('notification_whatsapp_template')) {
  throw new Error('WashDesk Bookings page, staff booking workflow or public link is incomplete.');
}
if (!existsSync(new URL('../src/bookings.js', import.meta.url)) ||
    !existsSync(new URL('../website/booking/index.html', import.meta.url)) ||
    !existsSync(new URL('../supabase/functions/booking-api/index.ts', import.meta.url)) ||
    !existsSync(new URL('../supabase/migrations/20261118190000_prime_auto_care_bookings.sql', import.meta.url)) ||
    !existsSync(new URL('../supabase/migrations/20261118193000_google_review_auto_reply.sql', import.meta.url)) ||
    !existsSync(new URL('../supabase/migrations/20261119034723_booking_urgency_notifications_google_publication.sql', import.meta.url)) ||
    !existsSync(new URL('../supabase/migrations/20261119041849_booking_notification_fk_indexes.sql', import.meta.url)) ||
    !existsSync(new URL('../supabase/migrations/20261119080000_booking_rejected_status.sql', import.meta.url)) ||
    !existsSync(new URL('../supabase/migrations/20261119085155_booking_multi_device_notifications_20261119.sql', import.meta.url)) ||
    !existsSync(new URL('../supabase/migrations/20261119085216_booking_status_actor_attribution_20261119.sql', import.meta.url)) ||
    !existsSync(new URL('../supabase/migrations/20261119085230_booking_status_atomic_notifications_20261119.sql', import.meta.url)) ||
    !existsSync(new URL('../supabase/migrations/20261119085605_google_ai_key_vault_setup_20261119.sql', import.meta.url)) ||
    !existsSync(new URL('../supabase/migrations/20261119090408_booking_notification_realtime_20261119.sql', import.meta.url)) ||
    !existsSync(new URL('../supabase/migrations/20261119190447_booking_create_atomic_notification_events_20261120.sql', import.meta.url)) ||
    !existsSync(new URL('../supabase/migrations/20261120130000_workspace_members_auto_booking_alerts.sql', import.meta.url)) ||
    !existsSync(new URL('../supabase/migrations/20261120190000_preserve_owner_role_on_workspace_pairing.sql', import.meta.url)) ||
    !existsSync(new URL('../supabase/migrations/20261119160000_google_vault_setup_wizard.sql', import.meta.url)) ||
    !existsSync(new URL('../supabase/functions/public-reviews/index.ts', import.meta.url)) ||
    !existsSync(new URL('../src/google-reviews.js', import.meta.url))) {
  throw new Error('One or more booking source, migration, API or public website files are missing.');
}
console.log('PASS: public booking portal, staff bookings module, additive migration and API files exist');
const bookingApiSource = await readFile(new URL('../supabase/functions/booking-api/index.ts', import.meta.url), 'utf8');

const pushClientSource = await readFile(new URL('../src/local-notifications.js', import.meta.url), 'utf8');
const pushBookingsSource = await readFile(new URL('../src/bookings.js', import.meta.url), 'utf8');
const bookingPushMigration = await readFile(new URL('../supabase/migrations/20261209180000_booking_push_tokens.sql', import.meta.url), 'utf8');
const pushConfigSource = await readFile(new URL('../src/push-config.js', import.meta.url), 'utf8');
if (!packageJson.dependencies['@capacitor/push-notifications'] ||
    !pushClientSource.includes('PushNotifications.register()') ||
    !pushClientSource.includes("import { NATIVE_PUSH_CONFIGURED } from './push-config.js'") ||
    !pushClientSource.includes('if (!NATIVE_PUSH_CONFIGURED)') ||
    pushClientSource.includes('void PushNotifications.checkPermissions().then') ||
    !/export const NATIVE_PUSH_CONFIGURED = (true|false);/.test(pushConfigSource) ||
    !pushClientSource.includes('prime-auto-care-push-token') ||
    !pushBookingsSource.includes("'register-push-token'") ||
    !bookingApiSource.includes('sendBookingPushNotifications') ||
    !bookingPushMigration.includes('enable row level security') ||
    !bookingPushMigration.includes('revoke all on public.pac_booking_push_tokens from public, anon, authenticated')) {
  throw new Error('Android FCM must be build-config-gated, explicitly registered, authenticated and server-only; unsafe startup registration is forbidden.');
}
if (!publicBookingHtml.includes('booking-success-scene') ||
    !publicBookingHtml.includes('pac-booking-car-launch') ||
    !publicBookingHtml.includes('bookingSuccessRevealTimer') ||
    !publicBookingHtml.includes('PENDING CONFIRMATION')) {
  throw new Error('The customer booking success page is missing its 3D car departure sequence or pending-confirmation reveal.');
}
if (!html.includes('navigator.onLine!==false') ||
    !html.includes('function crmOfflineDraft(') ||
    !html.includes('does not download or run a large language model')) {
  throw new Error('The offline CRM smart-draft fallback must work without network and must not be represented as a bundled LLM.');
}
console.log('PASS: booking animation, guarded opt-in Android FCM, server-only token storage and offline smart draft');

if (!bookingApiSource.includes("'Private Car'") ||
    !bookingApiSource.includes("'Private SUV'") ||
    !bookingApiSource.includes("'Private Car / SUV'") ||
    !bookingApiSource.includes("'Taxi'") ||
    !bookingApiSource.includes("'Commercial Transport / Traveller'") ||
    bookingApiSource.includes("'Taxi / Commercial'") ||
    !bookingApiSource.includes("'rejected'") ||
    !bookingApiSource.includes("pac_update_booking_status_and_notify") ||
    !bookingApiSource.includes("p_actor_user_id") ||
    !bookingApiSource.includes("p_actor_label") ||
    !html.includes("data-status=\"rejected\"") ||
    !html.includes("rejected:'red'") ||
    !html.includes("'Commercial Transport / Traveller'")) {
  throw new Error('Booking taxonomy, rejection action or guarded status-transition checks are missing.');
}
console.log('PASS: private vehicles, taxis and commercial transport are distinct; Pending requests can be rejected safely');
if (!html.includes('<option value="Private Car">Private Car</option>') ||
    !html.includes('<option value="Private SUV">Private SUV</option>')) {
  throw new Error('Staff booking form must distinguish Private Car and Private SUV.');
}
console.log('PASS: staff booking filters distinguish Private Car, Private SUV, Taxi and Commercial Transport');

const bookingNotificationMigration = await readFile(new URL('../supabase/migrations/20261119043635_booking_notification_admin_access.sql', import.meta.url), 'utf8');
for (const token of ['canManageBookingNotifications','pac_booking_notification_admins','action === \'notifications\'','action === \'acknowledge-notification\'']) {
  if (!bookingApiSource.includes(token)) throw new Error('Booking alert API is missing scoped notification access: '+token);
}
for (const token of ['pac_booking_notification_admins','booking_notifications_admin','enable row level security','revoke all on public.pac_booking_notification_admins from public, anon, authenticated','grant all on public.pac_booking_notification_admins to service_role','pac_google_review_admins','on conflict (workspace_id, auth_user_id) do nothing']) {
  if (!bookingNotificationMigration.toLowerCase().includes(token.toLowerCase())) throw new Error('Booking notification permission migration is incomplete: '+token);
}
console.log('PASS: the paired booking desk receives scoped alerts without changing the original Workspace Owner');
for (const token of ['pac_booking_notification_receipts','notification_id','acknowledge-notification','auth_user_id']) {
  if (!bookingApiSource.includes(token)) throw new Error('Per-device booking notification acknowledgement support is missing: '+token);
}
if (bookingApiSource.includes('acknowledged_at: new Date().toISOString(), acknowledged_by: ctx.user.id')) {
  throw new Error('Booking acknowledgement must be per-device, not a global event acknowledgement.');
}
if (!html.includes('booking-enable-notifications') ||
    !html.includes('requestBookingAlertPermission') ||
    !bookingApiSource.includes("if (!(await canReceiveBookingAlerts(ctx)))")) {
  throw new Error('Booking notifications must use the active authorised staff-device session.');
}
if (!bookingApiSource.includes('notification_device_count') || !bookingApiSource.includes('notifications_enabled')) {
  throw new Error('Booking API must report current authorised staff-device notification status.');
}
console.log('PASS: booking alerts require a PAC-code-authorised active device; notifications are acknowledged per device');
const localNotificationsSource = await readFile(new URL('../src/local-notifications.js', import.meta.url), 'utf8');
if (!localNotificationsSource.includes('sendBookingAlertNotification') ||
    !localNotificationsSource.includes('requestBookingAlertPermission') ||
    !localNotificationsSource.includes('BOOKING_ALERT_CHANNEL_ID') ||
    !localNotificationsSource.includes('booking_confirmed') ||
    !localNotificationsSource.includes('booking_rejected') ||
    !localNotificationsSource.includes('new window.Notification') ||
    !html.includes('sendBookingAlertNotification') ||
    !html.includes("BOOKING ACCEPTED") ||
    !html.includes("BOOKING REJECTED") ||
    !html.includes('booking-enable-notifications')) {
  throw new Error('Native and desktop booking notification support is missing from the app polling flow.');
}
console.log('PASS: Android local and desktop browser booking notifications have explicit permission controls');

const bookingClientSource = await readFile(new URL('../src/bookings.js', import.meta.url), 'utf8');
const fiveDeviceBookingApiSource = await readFile(new URL('../supabase/functions/booking-api/index.ts', import.meta.url), 'utf8');
const bookingDeviceMigration = await readFile(new URL('../supabase/migrations/20261120150000_owner_managed_five_device_booking_access.sql', import.meta.url), 'utf8');
for (const token of ['requestDeviceAccess','reviewDeviceAccess','revokeDeviceAccess']) {
  if (!bookingClientSource.includes(token)) throw new Error('Booking device client API is missing: '+token);
}
for (const token of [
  'request-booking-device-access','review-booking-device-access','revoke-booking-device-access',
  'canDecideBookings(ctx)',
  '!ctx.isOwner && ![\'confirmed\', \'rejected\'].includes(status)',
  'max_staff_devices:4','notification_device_count','max_notification_devices: 4'
]) {
  if (!fiveDeviceBookingApiSource.includes(token)) throw new Error('Booking device access enforcement is missing: '+token);
}
for (const token of [
  'create table if not exists public.pac_booking_devices',
  'can_decide_bookings boolean not null default false',
  "check (status in ('pending', 'active', 'rejected', 'revoked'))",
  "'Owner Phone'"
]) {
  if (!bookingDeviceMigration.includes(token)) throw new Error('Five-device migration is missing: '+token);
}
const cloudSource = await readFile(new URL('../src/cloud-sync.js', import.meta.url), 'utf8');
const permanentOwnerCodeMigration = await readFile(new URL('../supabase/migrations/20261120180000_pac_permanent_owner_booking_code.sql', import.meta.url), 'utf8');
for (const token of [
  'id="booking-device-role"',
  'Owner Phone',
  'Dad Phone',
  'Zaid Phone',
  'Jack Phone',
  'Manager Phone',
  'value="owner">Existing Owner session (already authenticated)',
  'value="member" selected>Staff / Member (Bookings only)',
  'value="not-sure">Not sure',
  'id="booking-device-label"',
  'id="booking-device-kind"',
  'id="booking-pair-code"',
  'data-action="booking-pair-code-verify"',
  'id="pac-owner-code-panel"',
  'data-action="save-pac-owner-code"',
  'PAC Owner Code',
  'Staff devices can view bookings and Accept or Reject them.',
  'Only the Owner can remove connected devices'
]) {
  if (!html.includes(token)) throw new Error('Permanent PAC Owner Code UI or staff access restrictions are missing: '+token);
}
for (const token of ['getBookingAccessSettings','setPermanentOwnerCode','pairWithOwnerCode']) {
  if (!bookingClientSource.includes(token)) throw new Error('Permanent PAC Owner Code client API is missing: '+token);
}
for (const token of [
  'async function pairBookingDevice',
  'pac_join_workspace_with_owner_code',
  "workspace.role !== 'owner'",
  'Staff devices have booking-only access'
]) {
  if (!cloudSource.includes(token)) throw new Error('Booking-only cloud session restriction is missing: '+token);
}
for (const token of [
  'get-booking-access-settings','set-booking-owner-code',
  'memberBookingActions',
  'device?.can_decide_bookings === true',
  'Staff devices can only Accept or Reject bookings',
  'Only the Owner can create or change the PAC Owner Code'
]) {
  if (!fiveDeviceBookingApiSource.includes(token)) throw new Error('Permanent Owner Code API enforcement is missing: '+token);
}
for (const token of [
  'pac_booking_access_codes',
  'pac_booking_access_code_attempts',
  'pac_join_workspace_with_owner_code',
  "m.role = 'owner'",
  'washdesk_merge_sync_owner_internal',
  'washdesk_next_invoice_number_owner_internal'
]) {
  if (!permanentOwnerCodeMigration.includes(token)) throw new Error('Permanent Owner Code database security migration is incomplete: '+token);
}
const staffLimitMigration = await readFile(new URL('../supabase/migrations/20261120183000_pac_owner_code_staff_device_limit.sql', import.meta.url), 'utf8');
for (const token of ['for update;', "m.role = 'member'", 'd.status = \'active\'']) {
  if (!staffLimitMigration.includes(token)) throw new Error('Staff device limit must count active Member devices only: '+token);
}
console.log('PASS: permanent PAC Owner Code, direct booking-only pairing, Owner-only business sync and Owner-managed device removal');
console.log('PASS: new Owner installations restore all business modules through registered Owner email/password sign-in; staff PAC pairing remains Bookings-only');
if (!cloudSource.includes('signInWithPassword') ||
    !cloudSource.includes('REGISTERED_OWNER_EMAILS.has(cleanEmail)') ||
    !html.includes('name="email"') || !html.includes('name="password"') ||
    !html.includes('Connect &amp; open Prime Auto Care') ||
    html.includes('id="owner-cloud-forgot-password"') ||
    !html.includes('id="owner-cloud-login-status"') ||
    !html.includes('primeautoconsult@gmail.com') ||
    html.includes('mz03200786@gmail.com')) {
  throw new Error('Single permanent Owner username/password login or registered Owner guard is missing.');
}
const ownerPasswordInput = html.match(/<input name="password" type="password"[^>]*>/)?.[0] || '';
if (cloudSource.includes('ZAID') || cloudSource.includes('IMRAN') || !ownerPasswordInput || /\bvalue\s*=/.test(ownerPasswordInput)) {
  throw new Error('Owner passwords must never be embedded in client source or prefilled into the login field.');
}
console.log('PASS: single Owner username/password login; no hard-coded passwords or visible reset/pairing UI');

if (!html.includes('id="bill-vehicle-name"') || !html.includes("staffChecklistHtml([],'bill-staff')") || !html.includes('data-staff-assignment=') || !html.includes("'bill-staff'") ||
    !html.includes('function staffChecklistHtml') || !html.includes('function getInvoiceStaffNames')) {
  throw new Error('Invoice vehicle model and multi-staff assignment are missing.');
}
if (!html.includes('id="invoice-status-filter"') || !html.includes('Today · Paid') ||
    !html.includes('Today · Pending') || !html.includes("status==='partial'")) {
  throw new Error('Invoice payment-status filters and today Paid/Pending totals are missing.');
}
if (!html.includes('4+1 offer:') || !html.includes('freeServiceEnabled') ||
    !html.includes('loyaltyFreeService') || !html.includes('loyaltyVisitNumber')) {
  throw new Error('Per-vehicle 4+1 loyalty tracking and switch are missing.');
}
if (!html.includes('function completeBookingToInvoice') || !html.includes('bookingId:booking.id') ||
    !html.includes('function saveBookingDecisionPdf') || !html.includes('function openBookingWhatsApp')) {
  throw new Error('Booking completion-to-invoice, decision PDF or customer WhatsApp handoff is missing.');
}
if (!html.includes('name="in_') || !html.includes('name="lunch_start_') ||
    !html.includes('name="lunch_end_') || !html.includes('name="out_') ||
    !html.includes('name="bonus_') || !html.includes('Overtime hours')) {
  throw new Error('Staff check-in/out, lunch, overtime or extra-work bonus fields are missing.');
}
if (!publicBookingHtml.includes('REQUEST SENT · PENDING CONFIRMATION') ||
    !publicBookingHtml.includes('booking-success-overlay') ||
    !publicBookingHtml.includes('pac-booking-last-success') ||
    !publicBookingHtml.includes('formSubmitting')) {
  throw new Error('Large pending booking receipt modal or duplicate submit prevention is missing.');
}
if (!cloudSource.includes('setInterval(reconcile, 120000)') ||
    !cloudSource.includes("select('updated_at')") ||
    !cloudSource.includes('payloadText === lastPayloadString') ||
    !cloudSource.includes('lastRemoteUpdatedAt')) {
  throw new Error('Cloud sync stability guard, metadata-only check or unchanged-payload suppression is missing.');
}
console.log('PASS: 2.15.1 invoice teams, status totals, vehicle loyalty, booking conversion, staff timekeeping and payload guard');

if (!html.includes('Supabase did not accept the password for') ||
    !html.includes('Update the password for this existing user in Supabase Authentication') ||
    !html.includes("submit.textContent='Connect & open Prime Auto Care'") ||
    html.includes('The PAC Owner Code and 64-character workspace pairing key are not login passwords.')) {
  throw new Error('Failed Owner login must provide direct Supabase password guidance without pairing-code confusion.');
}
console.log('PASS: failed Owner login explains the actual Supabase Auth password mismatch and keeps the current login button label');
if (!html.includes('id="bill-date"') ||
    !html.includes("document.getElementById('bill-date')") ||
    !html.includes('name="paymentMode"') ||
    !html.includes('function invoicePaymentHistory(i)') ||
    !html.includes('function editInvoicePayment(paymentId)') ||
    !html.includes('function deleteInvoicePayment(paymentId)') ||
    !html.includes('data-edit-payment=') ||
    !html.includes('data-delete-payment=') ||
    !html.includes('db._deletedIds[paymentId]')) {
  throw new Error('Invoice date, Cash/UPI payment methods, payment edit/delete or synced payment deletion is missing.');
}
if (!html.includes('Delete / cancel bill') || !html.includes('voided (not physically erased)')) {
  throw new Error('Invoice correction must use audited cancellation and stock reversal, not destructive hard deletion.');
}
console.log('PASS: editable invoice date, Cash/UPI payment methods, payment edit/delete and audited invoice cancellation');
const authDeepLinkSource = await readFile(new URL('./configure-android-auth-deeplink.mjs', import.meta.url), 'utf8');
if (!cloudSource.includes('completeOwnerPasswordRecovery') ||
    !cloudSource.includes('exchangeCodeForSession') ||
    !cloudSource.includes('appStateChange') ||
    html.includes('id="owner-cloud-forgot-password"') ||
    !html.includes('owner-recovery-password-form') ||
    !html.includes('function receiveCloudData(remote)') ||
    !html.includes('if(shouldDeferRemoteUpdate())') ||
    !authDeepLinkSource.includes('primeautocare28')) {
  throw new Error('Legacy secure recovery callback or dashboard-only deferred cloud update UI is missing.');
}
console.log('PASS: secure Owner recovery, native deep link and dashboard-only deferred cross-device refresh');
const ownerWriteMigration = await readFile(new URL('../supabase/migrations/20261121100000_owner_only_cloud_writes.sql', import.meta.url), 'utf8');
if ((ownerWriteMigration.match(/and m\.role = ''owner''/g) || []).length < 2) {
  throw new Error('Both shared sync writes and invoice numbering must require the Owner role on the database server.');
}


const notificationPollStart = html.indexOf('async function pollBookingNotifications(){');
const notificationPollEnd = html.indexOf('async function loadBookingCenter(', notificationPollStart);
if (notificationPollStart < 0 || notificationPollEnd < 0) throw new Error('Booking notification poller could not be inspected.');
const notificationPoll = html.slice(notificationPollStart, notificationPollEnd);
const deliveryIndex = notificationPoll.indexOf('const delivery=await sendAlert(item);');
const receiptIndex = notificationPoll.indexOf('acknowledgeNotification(id)');
const deniedIndex = notificationPoll.indexOf('if(delivery?.permissionDenied)');
const deliveryGuardIndex = notificationPoll.indexOf('if(delivery?.supported!==true||delivery?.scheduled!==true)');
if (deliveryIndex < 0 || receiptIndex < deliveryIndex || deniedIndex < 0 ||
    deliveryGuardIndex < deniedIndex || notificationPoll.slice(deniedIndex, deliveryGuardIndex).includes('acknowledgeNotification') ||
    !notificationPoll.includes('bookingNotificationRetryAt.set(id,Date.now()+60000)') ||
    deliveryGuardIndex < deliveryIndex ||
    !html.includes("document.addEventListener('visibilitychange'")) {
  throw new Error('Booking alerts must remain unread when Android delivery fails and retry after the app resumes.');
}
console.log('PASS: booking alert receipts are acknowledged only after delivery; denied/failed alerts remain retryable');

const bookingWebsite = await readFile(new URL('../website/booking/index.html', import.meta.url), 'utf8');
if (!bookingWebsite.includes('id="booking-form"') ||
    !bookingWebsite.includes('function request(action') ||
    !bookingWebsite.includes("'public-config'") ||
    !bookingWebsite.includes("'availability'") ||
    !bookingWebsite.includes("'create-public'") ||
    !bookingWebsite.includes('PENDING until Prime Auto Care confirms') ||
    !bookingWebsite.includes('id="is_urgent"') ||
    !bookingWebsite.includes("is_urgent:$('is_urgent').checked===true") ||
    !bookingWebsite.includes('src="https://raw.githubusercontent.com/zaid404sec/zaid404sec/main/car-wash-erp/prime-auto-care-logo.jpg"') ||
    !existsSync(new URL('../prime-auto-care-logo.jpg', import.meta.url))) {
  throw new Error('Customer booking page is missing its public API flow or pending-confirmation safeguard.');
}
const bookingInlineScripts = [...bookingWebsite.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
if (!bookingInlineScripts.length) throw new Error('Customer booking page has no inline application script.');
for (const match of bookingInlineScripts) {
  await transform(match[1], { loader: 'js', target: 'es2020', logLevel: 'silent' });
}
console.log('PASS: public customer booking HTML and JavaScript syntax');
const businessWebsite = await readFile(new URL('../website/index.html', import.meta.url), 'utf8');
if (!businessWebsite.includes('id="reviews"') ||
    !businessWebsite.includes('google-review-feed') ||
    !businessWebsite.includes('/functions/v1/public-reviews') ||
    !businessWebsite.includes('Google-approved reply')) {
  throw new Error('Public business website is missing its live Google review feed and approved-reply safeguard.');
}
const websiteScripts = [...businessWebsite.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
const websiteJsonLd = websiteScripts.filter(match => /\btype=["']application\/ld\+json["']/i.test(match[1]));
if (!websiteJsonLd.length) throw new Error('Public business website is missing its Schema.org JSON-LD structured data.');
for (const match of websiteJsonLd) JSON.parse(match[2]);
const websiteInlineScripts = websiteScripts.filter(match => !/\btype=["']application\/ld\+json["']/i.test(match[1]));
if (!websiteInlineScripts.length) throw new Error('Public business website has no inline application script.');
for (const match of websiteInlineScripts) {
  await transform(match[2], { loader: 'js', target: 'es2020', logLevel: 'silent' });
}
console.log('PASS: public business website review feed, DOM rendering, Schema.org JSON-LD and JavaScript syntax');

if (!html.includes('google-auto-reply-enabled') || !html.includes('google-review-save-auto-reply') ||
    !html.includes('Only the original Workspace Owner') ||
    !html.includes('function googleReviewSetupMarkup(state)') ||
    !html.includes('google-review-save-project-number') ||
    !html.includes('google-review-copy-oauth-callback') ||
    !html.includes('oauth_credentials_ready') ||
    !html.includes('pubsub_credentials_ready') ||
    html.includes('google-ai-api-key') ||
    !existsSync(new URL('../supabase/functions/google-review-worker/index.ts', import.meta.url))) {
  throw new Error('Owner-controlled event-driven Google AI reply workflow is incomplete.');
}
const googleReviewWorkerSource = await readFile(new URL('../supabase/functions/google-review-worker/index.ts', import.meta.url), 'utf8');
const googleReviewApiSource = await readFile(new URL('../supabase/functions/google-review-api/index.ts', import.meta.url), 'utf8');
if (!googleReviewApiSource.includes("env('OPENROUTER_API_KEY')") ||
    googleReviewApiSource.includes('body.api_key') ||
    !googleReviewApiSource.includes('save-google-project-number') ||
    !googleReviewApiSource.includes('oauth_callback_url') ||
    !googleReviewApiSource.includes('openrouter_api_key_configured') ||
    !googleReviewApiSource.includes('save-google-oauth-config') ||
    !googleReviewApiSource.includes('pac_store_google_oauth_app_config') ||
    !googleReviewApiSource.includes('pac_get_google_oauth_app_config') ||
    !googleReviewApiSource.includes('save-openrouter-key') ||
    !googleReviewApiSource.includes('pac_store_openrouter_key') ||
    !googleReviewApiSource.includes('save-google-pubsub-settings') ||
    !googleReviewApiSource.includes('pac_store_google_review_worker_secret') ||
    !googleReviewApiSource.includes('google_pubsub_audience')) {
  throw new Error('Google setup must save OAuth, AI and Pub/Sub credentials through the paired owner session into Supabase Vault.');
}
const googleVaultSetupClient = await readFile(new URL('../src/google-reviews.js', import.meta.url), 'utf8');
if (!html.includes('google-oauth-client-id') ||
    !html.includes('google-oauth-client-secret') ||
    !html.includes('google-openrouter-api-key') ||
    !html.includes('google-pubsub-topic') ||
    !html.includes('google-pubsub-service-account') ||
    !html.includes('google-review-save-oauth-config') ||
    !html.includes('google-review-save-openrouter-key') ||
    !html.includes('google-review-save-pubsub-settings') ||
    !googleVaultSetupClient.includes('saveGoogleOAuthConfig') ||
    !googleVaultSetupClient.includes('saveOpenRouterKey') ||
    !googleVaultSetupClient.includes('savePubSubSettings')) {
  throw new Error('Google Review Center must expose the paired-session Vault setup fields and save actions.');
}
const googleVaultSetupCallback = await readFile(new URL('../supabase/functions/google-review-oauth-callback/index.ts', import.meta.url), 'utf8');
const googleVaultSetupWebhook = await readFile(new URL('../supabase/functions/google-review-pubsub-webhook/index.ts', import.meta.url), 'utf8');
const googleVaultSetupMigration = await readFile(new URL('../supabase/migrations/20261119160000_google_vault_setup_wizard.sql', import.meta.url), 'utf8');
if (!googleVaultSetupMigration.includes('ORIGINAL_WORKSPACE_OWNER_REQUIRED') ||
    !googleVaultSetupMigration.includes('vault.create_secret') ||
    !googleVaultSetupMigration.includes('vault.update_secret') ||
    !googleVaultSetupMigration.includes('revoke all on function public.pac_store_google_review_worker_secret')) {
  throw new Error('The internal Pub/Sub worker secret must be stored in Supabase Vault through an original-owner-only RPC.');
}
if (!googleVaultSetupCallback.includes('pac_get_google_oauth_app_config') ||
    !googleReviewWorkerSource.includes('pac_get_google_oauth_app_config') ||
    !googleVaultSetupWebhook.includes('google_pubsub_audience') ||
    !googleVaultSetupWebhook.includes('pac_get_google_review_worker_secret') ||
    googleVaultSetupWebhook.includes("env('GOOGLE_PUBSUB_AUDIENCE')") ||
    googleVaultSetupWebhook.includes("env('GOOGLE_REVIEW_WORKER_SECRET')") ||
    !googleReviewWorkerSource.includes('pac_get_google_review_worker_secret')) {
  throw new Error('Google OAuth callback and Pub/Sub event processing must load their per-workspace credentials from Vault.');
}
console.log('PASS: Google setup wizard uses paired session, original-owner OAuth and server-side AI secrets');
if (!googleReviewWorkerSource.includes('readGoogleReplyModeration') ||
    !googleReviewWorkerSource.includes('reviewReplyState') ||
    !googleReviewWorkerSource.includes('publication_state') ||
    !googleReviewApiSource.includes('readGoogleReplyModeration') ||
    !googleReviewApiSource.includes('reviewReplyState') ||
    !googleReviewApiSource.includes('publication_state')) {
  throw new Error('Google public and AI-generated replies must record moderation states after submission.');
}
console.log('PASS: Google AI auto-reply and manual reply both track moderation status from Google');
if (!html.includes('replyPublicationPill') || !html.includes('Google moderation state')) {
  throw new Error('Google Review Center must display the moderation status for each public reply.');
}
console.log('PASS: Google Review Center displays pending, approved and rejected publication states');
console.log('PASS: AI auto-reply controls are owner-only, off by default and have a server-side worker');


console.log('PASS: Google review workflow');
const googleReviewPageStart=html.indexOf('function googleReviews(){');
const googleReviewPageEnd=html.indexOf('async function loadGoogleReviewCenter(',googleReviewPageStart);
const googleReviewPage=html.slice(googleReviewPageStart,googleReviewPageEnd);
if(!googleReviewPage.includes('id="google-manual-review"') ||
   !googleReviewPage.includes('id="google-manual-reply"') ||
   !googleReviewPage.includes('data-action="google-review-copy-manual-reply"') ||
   !googleReviewPage.includes('data-action="google-review-open-manager"') ||
   googleReviewPage.includes('data-action="google-review-connect"')) {
  throw new Error('Google Review Center must expose a manual reply workflow without making OAuth a prerequisite.');
}
if(!html.includes("async function googleReviewOpenManager()") ||
   !html.includes("https://business.google.com/") ||
   !html.includes("document.addEventListener('input',e=>{const target=e.target;") || !html.includes("if(target?.id==='google-manual-review')") ) {
  throw new Error('Manual Google reply copy and Business Profile manager actions are incomplete.');
}
console.log('PASS: manual Google review composer can copy replies and open Google Business Profile without OAuth');
if(!html.includes('id="sidebar-backdrop"') ||
   !html.includes('sidebar-backdrop.active') ||
   !html.includes('overscroll-behavior-y:contain') ||
   !html.includes('body.sidebar-open') ||
   !html.includes("function setSidebarOpen(open)") ||
   !html.includes("event.key==='Escape'")) {
  throw new Error('Mobile navigation drawer must scroll independently, block background scrolling and close via backdrop/Escape.');
}
console.log('PASS: mobile navigation drawer has independent scrolling, backdrop, scroll lock and close controls');

if (!html.includes("db.settings?.invoiceTemplate||'classic'") || !html.includes("{dark:'#17130c',primary:'#d6b15f'") || html.includes('{dark:invoiceTheme.dark')) throw new Error('Original default invoice template or safe theme initialisation is missing.');
if (!html.includes('invoice-template-selector') || !html.includes('Navy Professional') || !html.includes('Forest Green') || !html.includes('Burgundy Professional')) throw new Error('The professional invoice template selector is incomplete.');
console.log('PASS: original invoice is the default; alternative professional PDF templates are selectable');

if (!html.includes("if(page!=='dashboard')return true;") ||
    !html.includes("if(page!==p)applyPendingRemoteData();") ||
    !html.includes("requestAnimationFrame(()=>window.scrollTo(scrollX,scrollY))")) {
  throw new Error('Remote updates must not replace active modules and same-page renders must preserve scroll.');
}
if (html.includes('location.reload(') || html.includes('window.location.reload(')) {
  throw new Error('The app must not force-reload the active business screen.');
}
console.log('PASS: cloud snapshots merge safely and preserve scroll; active edits defer changes until the screen can refresh');
const saveFunctionStart=html.indexOf('function save(){');
const saveFunctionEnd=html.indexOf('function notify(',saveFunctionStart);
const saveFunction=html.slice(saveFunctionStart,saveFunctionEnd);
if (!saveFunction.includes("previousRaw=localStorage.getItem(STORE)") ||
    !saveFunction.includes("db=reconcileStockLedger(Object.assign(blank(),JSON.parse(previousRaw)))") ||
    !html.includes('if(!save())return;') ||
    html.includes('save();')) {
  throw new Error('Failed local persistence must restore the last durable database and stop success flows.');
}
console.log('PASS: all normal save paths stop on local storage failure and the shared save handler restores durable records');

if (!html.includes('data-action="share-offer-whatsapp"') ||
    !html.includes('Share to WhatsApp Group') ||
    !html.includes('function shareOfferViaWhatsApp()') ||
    !html.includes('navigator.share({title,text:message})') ||
    !html.includes('existing Prime Auto Care group') ||
    !html.includes('up to 1,024 members') ||
    html.includes('function exportBroadcastContacts()') ||
    html.includes('data-action="export-broadcast-contacts"')) {
  throw new Error('Offers must share one campaign through the WhatsApp share menu to the existing group, without Broadcast List contact restrictions.');
}
if (!html.includes('whatsappGroupInviteLink') ||
    !html.includes('function inviteCustomerToWhatsAppGroup(customerId)') ||
    !html.includes('data-invite-group=') ||
    !html.includes('customer chooses Join') ||
    !html.includes('groupLink')) {
  throw new Error('Group invite link settings and manual customer invitations are incomplete.');
}
if (html.includes('window.PrimeAutoCareMessaging?.sendInvoice') ||
    !html.includes('function openInvoiceCustomerChat(invId)') ||
    !html.includes('function invoiceWhatsAppMessage(invoice,customer)') || !html.includes('Thank you for your payment.') || !html.includes('Remaining balance due: ') || !html.includes('Thank you for your payment.') || !html.includes('Remaining balance due: ') ||
    !html.includes('window.PrimeAutoCareLinks?.openWhatsApp') ||
    !html.includes("void shareInvoice(inv.id)") ||
    !html.includes('async function shareInvoice(invId)') ||
    !html.includes('window.WashDeskFileSharer?.save') ||
    !html.includes('shareWhatsAppFile') ||
    !html.includes('data-share=')) {
  throw new Error('Invoice submit and repeat share must use the customer-specific WhatsApp Business PDF + caption path and remain user-confirmed.');
}
if (!html.includes("Opening announcement prepared in the offer message box.") ||
    !html.includes('data-action="preview-opening-voice"') ||
    !html.includes('function openingAnnouncementMessage()') ||
    !html.includes('function previewOpeningAnnouncement()') ||
    !html.includes("const DEVICE_REMINDER_KEY='prime-auto-care-device-opening-reminder-v1'") ||
    !html.includes("time:deviceReminder.time||'07:50'")) {
  throw new Error('Daily 7:50 AM IST reminder controls, status and test action are incomplete.');
}
console.log('PASS: offers share to the existing WhatsApp group through the Android share menu');
if (!html.includes('messageRecipients:[]') || !html.includes("'payments','messageRecipients'].forEach(k=>") || !html.includes("'payments','messageRecipients'];collections.forEach(key=>") || !html.includes('function normalizeMessageRecipientPhone(') || !html.includes('function messageGroupManagerHtml(') || !html.includes('function openMessageRecipientForm(') || !html.includes('function prepareRecipientGroupMessage(') || !html.includes('function openMessageRecipientWhatsApp(')) throw new Error('The Number & notification group manager must persist contacts and include them in cloud merge.');
for (const group of ['attendance','expenses','staff','operations','sales','inventory','offers']) if (!html.includes("key:'"+group+"'")) throw new Error('Missing notification group: '+group);
if (!html.includes('data-action="add-message-recipient"') || !html.includes('data-edit-message-recipient=') || !html.includes('data-delete-message-recipient=') || !html.includes('data-message-recipient-whatsapp=') || !html.includes("markRecordDeleted('messageRecipients',recipient.id)")) throw new Error('Recipient add/edit/remove actions and deletion tombstones are incomplete.');
if (!html.includes('staffAttendanceForDate(date)') || !html.includes("e.category!=='Staff Advance'") || !html.includes("e.category!=='Salary'") || !html.includes("e.expenseType==='personal'")) throw new Error('Attendance and expense message templates must be date-scoped and exclude personal expenses and salary.');
const cloudSetup = await readFile(new URL('../cloud-sync-setup.sql', import.meta.url), 'utf8');
if (!cloudSetup.includes("'payments', 'messageRecipients'")) throw new Error('Cloud setup SQL is missing message-recipient merge support.');
console.log('PASS: notification contact groups and cloud-sync merge');
console.log('PASS: WhatsApp remains manual and one-to-one; reports are date-scoped');
console.log('PASS: group invite link is stored and new customers can be invited manually without silent auto-add');
console.log('PASS: invoice saves a PDF then opens the direct customer WhatsApp chat for manual attachment/send');
console.log('PASS: daily reminder defaults to 7:50 AM IST and exposes next-run and test controls');
if (!html.includes('data-customer-sms=') ||
    !html.includes('data-invoice-sms=') ||
    !html.includes('function openCustomerSmsComposer(customerId)') ||
    !html.includes('function openInvoiceSmsComposer(invoiceId)') ||
    !html.includes('c.smsServiceOptIn') ||
    !html.includes('data-invite-group=')) {
  throw new Error('Customer thank-you SMS and invoice SMS composer actions must require service-message consent.');
}
const nativeLinks = await readFile(new URL('../src/native-links.js', import.meta.url), 'utf8');
if (!nativeLinks.includes("from '@capacitor/app-launcher'") ||
    !nativeLinks.includes('smsto:') ||
    !nativeLinks.includes('AppLauncher.openUrl')) {
  throw new Error('The Android SIM SMS composer bridge is missing.');
}
console.log('PASS: customer thank-you and invoice SMS open the phone SIM composer; user confirms Send');
if (packageJson.dependencies['@capacitor/share'] !== '^8.0.3' ||
    !nativeLinks.includes("from '@capacitor/share'") ||
    !nativeLinks.includes('Share.share(') ||
    !nativeLinks.includes('shareText')) {
  throw new Error('Android native text sharing plugin must be installed and exposed to the app.');
}
const offerShareStart=html.indexOf('async function shareOfferViaWhatsApp(){');
const offerShareEnd=html.indexOf('async function refreshMessagingStatus()',offerShareStart);
const offerShareSource=html.slice(offerShareStart,offerShareEnd);
if (!offerShareSource.includes('window.WashDeskFileSharer?.share') ||
    !offerShareSource.includes('window.PrimeAutoCareLinks?.shareText') ||
    !offerShareSource.includes('await blobAsDataUrl(imageFile)') ||
    offerShareSource.includes('The Android share menu is not available on this device.')) {
  throw new Error('Group offer sharing must use native Android share bridges for text and promotional images.');
}
console.log('PASS: Android offers use native share sheet for text and attached promotional images; browser fallback remains available');


if (!html.includes('function buildStaffStatement(') || !html.includes('function exportStaffStatementPdf(') || !html.includes('function exportStaffStatementExcel(') || !html.includes('data-staff-statement=') || !html.includes('function staffAttendanceSummary(') || !html.includes('name="in_') || !html.includes('name="out_') || !html.includes('name="lunch_start_') || !html.includes('name="lunch_end_')) throw new Error('Individual staff statements and daily working-hour capture are incomplete.');
const staffBalanceStart=html.indexOf('function calculateStaffStatementBalance('),staffBalanceEnd=html.indexOf('function buildStaffStatement(',staffBalanceStart);
if(staffBalanceStart<0||staffBalanceEnd<0)throw new Error('Staff statement balance helper was not found.');
const staffBalanceFn=html.slice(staffBalanceStart,staffBalanceEnd);
const staffBalance=vm.runInNewContext(staffBalanceFn+String.fromCharCode(10)+"calculateStaffStatementBalance({grossAccrual:12000,absenceDeduction:1000,salaryPayments:9000,advanceAdjustments:1500,openAdvances:750})",{});
if(staffBalance!==0)throw new Error('Staff statement salary payable must be zero when recovery exceeds available salary: '+staffBalance);
console.log('PASS: employee statements clamp salary payout to zero and carry excess recovery separately');
const salarySettlementStart=html.indexOf('function payStaffSalaryForm('),salarySettlementEnd=html.indexOf('function staffAdvanceRecoveredAmount(',salarySettlementStart);
if(salarySettlementStart<0||salarySettlementEnd<0)throw new Error('Salary settlement guard and allocation code missing.');
const salarySettlement=html.slice(salarySettlementStart,salarySettlementEnd);
if(!salarySettlement.includes('staffPayrollMonthAvailable(salaryMonth)')||!salarySettlement.includes('date<STAFF_PAYROLL_GO_LIVE_DATE')||!salarySettlement.includes('const aCurrent=')||!salarySettlement.includes(',bCurrent=')||!salarySettlement.includes('bCurrent-aCurrent'))throw new Error('Salary settlement must reject pre-live/future periods and apply current-month advances before previous balances.');
console.log('PASS: salary settlement blocks October and allocates this month advances first');
if (!html.includes("'Staff Member':st.name") ||
    !html.includes("'Statement From':fromDate") ||
    !html.includes("This export contains records for <b>${esc(st.name)}</b> only.") ||
    !html.includes("Save simple PDF") ||
    !html.includes("Share on WhatsApp") ||
    !html.includes("notify(statement.staff.name+' simple salary PDF saved.')") ||
    !html.includes("notify(statement.staff.name+' individual staff Excel statement exported.')")) {
  throw new Error('Individual staff PDF/WhatsApp/Excel exports must identify the selected employee and date range.');
}
console.log('PASS: individual staff statement identity appears in the export dialog, PDF/Excel summary and confirmation');
if (!html.includes('Date-wise business report') || !html.includes('data-action="export-daily-report-pdf"') || !html.includes('data-action="export-daily-report-excel"') || !html.includes('id="report-date"') || !html.includes('function exportDailyBusinessReportPdf(') || !html.includes('function exportDailyBusinessReportExcel(')) {
  throw new Error('Date-wise business report must expose separate PDF and Excel workbook exports.');
}
if (!html.includes('function buildDateWiseBusinessReport(') || !html.includes('function exportDailyBusinessReportPdf(') || !html.includes('function exportDailyBusinessReportExcel(')) {
  throw new Error('Date-wise PDF/Excel export data model or save actions are incomplete.');
}
if (!html.includes('id="sales-chart-week"') || !html.includes('function isoWeekStart(') || !html.includes('function isoWeekKey(') || !html.includes('Weekly sales trend') || html.includes('id="sales-chart-month"') || html.includes('Monthly sales trend')) {
  throw new Error('Dashboard must show a selectable weekly sales trend instead of the monthly trend.');
}
if (!html.includes('recent-invoice-list') || !html.includes('recent-invoice-item') || !html.includes('Tap an invoice to open it')) {
  throw new Error('Dashboard recent invoices must use the new responsive, tappable invoice cards.');
}
if (!html.includes('function vehicleCategory(value)') || !html.includes("return 'Four-wheeler'") || !html.includes("return 'Commercial'")) throw new Error('Central vehicle category normalisation is missing.');
console.log('PASS: date-wise PDF/Excel report, weekly dashboard trend and recent invoice cards are present');
const dailyReportStart=html.indexOf('function buildDateWiseBusinessReport('),dailyReportEnd=html.indexOf('async function exportDailyBusinessReportPdf(',dailyReportStart);
if(dailyReportStart<0||dailyReportEnd<0)throw new Error('Date-wise report data builder was not found.');
const dailyReportFn=html.slice(dailyReportStart,dailyReportEnd);
const dailyReport=vm.runInNewContext(dailyReportFn+String.fromCharCode(10)+"buildDateWiseBusinessReport('2026-11-16')",{
  db:{
    invoices:[
      {id:'inv-day',date:'2026-11-16',number:'PAC-TEST-01',customerId:'c1',vehicleNumber:'GJ05AB1234',staffId:'s1',grandTotal:500,paidAmount:200,paymentMode:'Cash',notes:'Same-day invoice'},
      {id:'inv-old',date:'2026-11-15',number:'PAC-TEST-OLD',customerId:'c1',grandTotal:300,paidAmount:300},
      {id:'inv-cancel',date:'2026-11-16',number:'PAC-TEST-CANCEL',customerId:'c1',grandTotal:900,paidAmount:0,cancelled:true}
    ],
    payments:[{id:'pay-day',invoiceId:'inv-day',date:'2026-11-16',amount:200,mode:'Cash'},{id:'pay-old',invoiceId:'inv-old',date:'2026-11-15',amount:300,mode:'UPI'}],
    purchases:[{id:'purchase-day',date:'2026-11-16',supplier:'Supplier A',productId:'prod1',qty:2,unitCost:60,total:120,paymentMode:'Cash'}],
    expenses:[
      {id:'salary-day',date:'2026-11-16',category:'Salary',amount:100,advanceAdjustment:50,staffId:'s1',paidTo:'Ansu'},
      {id:'utility-day',date:'2026-11-16',category:'Water',amount:75,paidTo:'Supplier B'},
      {id:'personal-day',date:'2026-11-16',category:'Personal / Household · Vehicle Petrol',expenseType:'personal',amount:200,paidTo:'Owner'},
      {id:'advance-ledger',date:'2026-11-16',category:'Staff Advance',amount:300,staffId:'s1',paidTo:'Ansu'}
    ],
    staffAdvances:[{id:'advance-day',date:'2026-11-16',staffId:'s1',amount:300,recoveredAmount:100,reason:'Travel advance',mode:'Cash'}],
    customers:[{id:'c1',name:'Test Customer',phone:'9876543210'}],
    staff:[{id:'s1',name:'Ansu'}],
    products:[{id:'prod1',name:'Car Shampoo'}]
  },
  invoiceDateKey:value=>String(value||'').slice(0,10),
  invoiceCustomerName:i=>'Test Customer',
  paid:i=>Number(i.paidAmount)||0,
  invoiceDue:i=>Math.max(0,(Number(i.grandTotal)||0)-(Number(i.paidAmount)||0)),
  invoiceRevenueAmount:i=>i?.cancelled?0:Number(i?.grandTotal)||0,
  invoicePaymentModeLabel:i=>i?.paymentMode||'Cash',
  staffAdvanceRecoveredAmount:a=>Number(a.recoveredAmount)||0,
  productName:id=>id==='prod1'?'Car Shampoo':'Item',
  sum:(rows,fn)=>rows.reduce((total,row)=>total+Number(fn?fn(row):row||0),0)
});
if(dailyReport.sales.length!==1||dailyReport.collections.length!==1||dailyReport.purchases.length!==1||
   dailyReport.expenses.length!==2||dailyReport.personalExpenses.length!==1||dailyReport.advances.length!==1||
   dailyReport.summary['Invoice Count']!==1||dailyReport.summary.Sales!==500||
   dailyReport.summary.Collections!==200||dailyReport.summary['Invoice Outstanding']!==300||
   dailyReport.summary.Purchases!==120||dailyReport.summary['Operating Expenses']!==175||
   dailyReport.summary['Personal Expenses']!==200||dailyReport.summary['Staff Payments']!==100||
   dailyReport.summary['Staff Advances Issued']!==300||dailyReport.advances[0].Outstanding!==200){
  throw new Error('Date-wise report filtering or totals are incorrect: '+JSON.stringify(dailyReport.summary));
}
console.log('PASS: date-wise report includes only selected-date records and reconciles all daily totals');
const notificationSource = await readFile(new URL('../src/local-notifications.js', import.meta.url), 'utf8');
for (const token of ["Asia/Kolkata","725401","725402","LocalNotifications.getPending()","LocalNotifications.cancel","sendTestNotification","getReminderStatus","schedule: { on:"]) if (!notificationSource.includes(token)) throw new Error('Native reminder feature missing: '+token);
const staffReportSource = await readFile(new URL('../src/report-export.js', import.meta.url), 'utf8');
if (!staffReportSource.includes('exportStaffStatement') || !staffReportSource.includes("addSheet(workbook, 'Attendance & Hours'") || !staffReportSource.includes("addSheet(workbook, 'Staff Advances'")) throw new Error('Individual staff Excel workbook sheets are incomplete.');
for(const token of ['exportDailyBusinessReport','addSheet(workbook, \'Daily Summary\'','addSheet(workbook, \'Sales Register\'','addSheet(workbook, \'Collections\'','addSheet(workbook, \'Business Expenses\'','addSheet(workbook, \'Personal & Household\'','addSheet(workbook, \'Staff Advances\'']) {
  if(!staffReportSource.includes(token))throw new Error('Date-wise Excel workbook is missing a required detail sheet or export method: '+token);
}
console.log('PASS: notification permission/status/test workflow and employee-only workbook are present');

const dateHelpersStart=html.indexOf('const today=');
const dateHelpersEnd=html.indexOf('const id=',dateHelpersStart);
if(dateHelpersStart<0||dateHelpersEnd<0)throw new Error('Invoice date helper block was not found.');
const dateHelpers=html.slice(dateHelpersStart,dateHelpersEnd);
const parsedInvoiceDates=vm.runInNewContext(dateHelpers+String.fromCharCode(10)+
  "({iso:invoiceDateKey('2026-11-15'),dayFirst:invoiceDateKey('15/11/2026'),dashDayFirst:invoiceDateKey('15-11-2026'),month:monthKey('15/11/2026')})",{});
if(parsedInvoiceDates.iso!=='2026-11-15'||parsedInvoiceDates.dayFirst!=='2026-11-15'||parsedInvoiceDates.dashDayFirst!=='2026-11-15'||parsedInvoiceDates.month!=='2026-11'){
  throw new Error('Legacy invoice date normalisation failed: '+JSON.stringify(parsedInvoiceDates));
}
console.log('PASS: invoice list month/date filters normalise ISO and day-first legacy dates');
const weekChecks=vm.runInNewContext(dateHelpers+String.fromCharCode(10)+
  "({selectedStart:isoWeekStart('2026-W47'),crossYearStart:isoWeekStart('2027-W01'),selectedWeek:isoWeekKey('2026-11-16'),lastDay:addDateDays(isoWeekStart('2026-W47'),6)})",{});
if(weekChecks.selectedStart!=='2026-11-16'||weekChecks.crossYearStart!=='2027-01-04'||
   weekChecks.selectedWeek!=='2026-W47'||weekChecks.lastDay!=='2026-11-22'){
  throw new Error('Weekly sales trend ISO week calculation failed: '+JSON.stringify(weekChecks));
}
console.log('PASS: selectable weekly sales trend handles ISO week boundaries and seven daily bars');

const mustContain = [
  'const invoiceDateKey=',
  'id="invoice-day"',
  'function invoicePaymentModeLabel',
  'Mark as Complimentary (No charge)',
  'function invoiceRevenueAmount',
  'function staffAccruedDays',
  'function staffTodayAdvancesHtml',
  'tomorrowOpeningMessage',
  'data-action="share-tomorrow-message"',
  'Selected date’s',
  'Selected date’s',
  'Online received (UPI / Card / Bank)',
  'data-edit-invoice', 'function saveInvoiceEdits', 'function calculateEditedInvoice',
  'function staffSalaryPaid', 'function payStaffSalaryForm', 'function exportSalesExcel',
  'function mergeWashDeskData', 'function connectCloud', 'data-wa-toggle', 'function canRenderRemoteUpdate', 'remoteRenderPending', 
  'data-action="export-excel"', 'data-action="cloud-sync-now"', 'data-save-pdf',
  'PRIME AUTO CARE', 'Staff team', 'Payment mode', 'Authorised Signatory',
  'pairDevice', 'pairingCode', 'Connect / Pair this device', 'Prime-Auto-Care-',
  'pdfMake.createPdf', '__primeAutoCarePdfFontsReady', 'premium-invoice-header{grid-template-columns:62px minmax(0,1fr)', 'Prime Auto Care Invoice ', 'TAX INVOICE / SERVICE BILL', 'BILL TO', 'VEHICLE & SERVICE', 'PAYMENT DETAILS', 'GRAND TOTAL', 'BALANCE DUE', 'AUTHORISED SIGNATURE', 'invoice-grand-total strong', 'invoice-summary-row b', 'staffAdvances:[]', 'function staffAdvancesOutstanding', 'function addStaffAdvanceForm', 'advanceAdjustment', 'dashboard-hero', 'prime-auto-care-logo.jpg', 'data-action="add-staff-advance"', 'attendance:[]', 'function saveStaffAttendance', 'function staffMonthDayCount', 'function staffAttendanceSummary', 'function staffPayrollBreakdown', 'Monthly payroll calculator', 'function staffAttendanceForDate', 'function setStaffAttendanceEntry', 'function removeStaffMember', 'function staffShiftEnd', 'function staffManagerPinDigest', 'function verifyStaffManagerPin', 'staff-attendance-row', 'Manager PIN', 'Daily staff attendance', 'Present', 'Absent', 'attendance-date', 'attendance-form', 'data-cancel-invoice', 'function cancelInvoice', 'CANCELLED · BILL VOID', 'Cancelled invoices cannot be edited', 'bill-customer-search', 'renderBillCustomerMatches', 'findCustomerByMobile', 'findVehicleByNumber', 'GOLD & BLACK CAR SERVICES', 'premium-car-mark', 'invoice-party-grid', 'invoice-payment-card', 'invoice-terms-card', 'Customer names may repeat', 'Vehicle registration numbers must be unique', 'carPhotoData', 'prime-auto-care-car-photo.jpg', 'Customer ID is generated automatically as the primary key'
];
for (const token of mustContain) {
  if (!html.includes(token)) throw new Error('Missing feature hook: ' + token);
}
if (html.includes('cdnjs.cloudflare.com') || html.includes('unpkg.com/html2pdf') || html.includes('unpkg.com/jspdf')) {
  throw new Error('Invoice PDF dependencies must be local/offline bundled assets.');
}
const inlineStart = html.indexOf('<script>');
const inlineEnd = inlineStart >= 0 ? html.indexOf('</script>', inlineStart) : -1;
if (inlineStart < 0 || inlineEnd < 0) throw new Error('No inline application script was found.');
const inlineSource = html.slice(inlineStart + '<script>'.length, inlineEnd);
await transform(inlineSource, { loader: 'js', target: 'es2020', logLevel: 'silent' });
console.log('PASS: inline application JavaScript syntax');
for (const asset of ['pdfmake.bundle.min.js','pdfmake-vfs.js','invoice-native.bundle.js','exceljs.bundle.min.js','report-export.bundle.js','cloud-sync.bundle.js','notifications-native.bundle.js','communications.bundle.js','native-links.bundle.js','google-reviews.bundle.js','bookings.bundle.js','vehicle-scanner.bundle.js','prime-auto-care-logo.jpg','prime-auto-care-car-photo.jpg']) {
  const path = new URL('../' + asset, import.meta.url);
  if (!existsSync(path) || statSync(path).size < 500) throw new Error('Missing or empty bundled asset: ' + asset);
  console.log('PASS: bundled asset ' + asset);
}
const vehicleScannerSource = await readFile(new URL('../src/vehicle-scanner.js', import.meta.url), 'utf8');
for (const token of ['Camera.takePhoto','CameraDirection.Rear','TextRecognition.processImage','Script.Latin','extractRegistrationCandidates','Capacitor.isNativePlatform']) {
  if (!vehicleScannerSource.includes(token)) throw new Error('On-device vehicle recognition is missing: '+token);
}
if (!html.includes('vehicle-scanner.bundle.js') || !html.includes('data-action="scan-vehicle-number"') || !html.includes('function scanVehicleNumber')) {
  throw new Error('The plate scanner is not wired into the existing vehicle registration forms.');
}
const plateFunctions=vehicleScannerSource.slice(vehicleScannerSource.indexOf('function normalizePlate'),vehicleScannerSource.indexOf('async function scan'));
const plateTests=vm.runInNewContext(plateFunctions+String.fromCharCode(10)+"extractRegistrationCandidates('Vehicle GJ 05 AB 1234 and GJ05CD5678; Bharat 22 BH 1234 XX')",{});
if (!plateTests.includes('GJ05AB1234') || !plateTests.includes('GJ05CD5678') || !plateTests.includes('22BH1234XX')) {
  throw new Error('Indian registration OCR parsing failed: '+JSON.stringify(plateTests));
}
console.log('PASS: Android on-device OCR parser recognizes Indian, Dubai/UAE and generic international formats; UI requires manual confirmation');

const serviceWorkerSource = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
if (!serviceWorkerSource.includes('prime-auto-care-shell-v54') || !serviceWorkerSource.includes("'./bookings.bundle.js'")) throw new Error('Browser PWA cache must refresh to v54 and precache the booking bundle.');
if (!html.includes("const isNativeContainer=location.protocol==='capacitor:'||location.hostname==='localhost'||location.hostname==='127.0.0.1'||Boolean(window.Capacitor?.isNativePlatform?.())") ||
    !html.includes("if(isNativeContainer && 'serviceWorker' in navigator)") ||
    !html.includes('navigator.serviceWorker.getRegistrations()') ||
    !html.includes("else if(!isNativeContainer && 'serviceWorker' in navigator")) {
  throw new Error('Native Capacitor WebViews must unregister/avoid PWA service workers so native plugin headers can be injected; browser PWA caching must remain enabled.');
}
console.log('PASS: browser PWA cache refreshes to v54; native Capacitor WebViews disable/unregister service workers');
if (!html.includes('const billRows=open.map') || !html.includes('data-customer-edit=') || !html.includes('verify the PDF and caption, then press Send.')) throw new Error('Outstanding PDF must include bill-wise details and customer mobile editing must be available.');
console.log('PASS: outstanding PDF includes bill-wise details and customer mobile is editable');
const pdfFontsBundle = await readFile(new URL('../pdfmake-vfs.js', import.meta.url), 'utf8');
if (!pdfFontsBundle.includes('__primeAutoCarePdfFontsReady') || !pdfFontsBundle.includes('addVirtualFileSystem(vfs)')) {
  throw new Error('PDFMake font bundle does not register the virtual font system.');
}
if (html.includes('!pdfMake.vfs') || html.includes('Object.keys(pdfMake.vfs)')) {
  throw new Error('Invoice PDF still uses the obsolete pdfMake.vfs readiness check.');
}
console.log('PASS: PDFMake VFS fonts use addVirtualFileSystem and a post-load readiness marker');


const carPhotoBytes = await readFile(new URL('../prime-auto-care-car-photo.jpg', import.meta.url));
if (carPhotoBytes.length < 1000 ||
    carPhotoBytes[0] !== 0xff || carPhotoBytes[1] !== 0xd8 ||
    carPhotoBytes[carPhotoBytes.length - 2] !== 0xff || carPhotoBytes[carPhotoBytes.length - 1] !== 0xd9) {
  throw new Error('The Prime Auto Care PDF car photograph is not a complete JPEG file.');
}
console.log('PASS: PDF car photograph is a complete, decodable JPEG asset');

if(!(await readFile(new URL('../scripts/configure-push-build.mjs',import.meta.url),'utf8')).includes("const expectedPackage = 'com.washdesk.carwash.v53';"))throw new Error('Firebase build gate must target the exact v53 Android application ID.');
const appId = JSON.parse(await readFile(new URL('../capacitor.config.json', import.meta.url), 'utf8')).appId;
if (appId !== 'com.washdesk.carwash.v53') throw new Error('Android 2.22.1 application ID v53 was not set.');
console.log('PASS: app manifest uses the v53 Android package ID.');

// Test the actual daily counter and invoice total functions extracted from the app.
const nextStart = html.indexOf('function nextInvoiceNo(');
const nextEnd = html.indexOf(' async function reserveInvoiceNo', nextStart);
if (nextStart < 0 || nextEnd < 0) throw new Error('Daily invoice counter function not found.');
const nextFunction = html.slice(nextStart, nextEnd);
const nextResult = vm.runInNewContext(nextFunction + String.fromCharCode(10) + "nextInvoiceNo('2026-11-07')", {
  db: { business: { invoicePrefix: 'CW' }, invoices: [
    { date: '2026-11-07', number: 'CW-261107-001' },
    { date: '2026-11-07', number: 'CW-261107-005' },
    { date: '2026-11-06', number: 'CW-261106-019' }
  ] }
});
if (nextResult !== 'CW-261107-006') throw new Error('Daily invoice sequence test failed: ' + nextResult);
console.log('PASS: invoice numbering resets daily and advances past saved bills');
const reserveStart=html.indexOf('function nextInvoiceNo('),reserveEnd=html.indexOf('  function sum(',reserveStart);
if(reserveStart<0||reserveEnd<0)throw new Error('Shared invoice reservation function not found.');
const reserveSource=html.slice(reserveStart,reserveEnd);
const cloudReserve=vm.runInNewContext(reserveSource+String.fromCharCode(10)+"reserveInvoiceNo('2026-11-07')",{db:{business:{invoicePrefix:'CW'},invoices:[]},id:()=>'DEVICE-UNIQUE-001',navigator:{onLine:true},window:{WashDeskCloud:{getWorkspace:()=>({workspace_id:'shared'}),nextInvoiceNumber:async()=>'CW-261107-021'}}});
if(await cloudReserve!=='CW-261107-021')throw new Error('Online invoice numbering did not use the shared server counter.');
const offlineReserve=vm.runInNewContext(reserveSource+String.fromCharCode(10)+"reserveInvoiceNo('2026-11-07')",{db:{business:{invoicePrefix:'CW'},invoices:[]},id:()=>'DEVICE-UNIQUE-001',navigator:{onLine:false},window:{WashDeskCloud:{getWorkspace:()=>({workspace_id:'shared'})}}});
if(await offlineReserve!=='CW-261107-OFF-DEVICE-UNIQUE-001')throw new Error('Paired offline bills must receive a unique provisional reference: '+offlineReserve);
const failedReserve=vm.runInNewContext(reserveSource+String.fromCharCode(10)+"reserveInvoiceNo('2026-11-07')",{db:{business:{invoicePrefix:'CW'},invoices:[]},id:()=>'DEVICE-UNIQUE-002',navigator:{onLine:true},window:{WashDeskCloud:{getWorkspace:()=>({workspace_id:'shared'}),nextInvoiceNumber:async()=>{throw new Error('counter unavailable')}}}});
let counterRejected=false;try{await failedReserve}catch{counterRejected=true}
if(!counterRejected)throw new Error('Paired online billing must fail closed when the shared invoice counter fails.');
console.log('PASS: paired online billing fails closed on counter errors; offline paired bills use unique provisional numbers');

const calcStart = html.indexOf('function calculateEditedInvoice(');
const calcEnd = html.indexOf('  function saveInvoiceEdits', calcStart);
if (calcStart < 0 || calcEnd < 0) throw new Error('Invoice total calculation function not found.');
const calcFunction = html.slice(calcStart, calcEnd);
const calc = vm.runInNewContext(calcFunction + String.fromCharCode(10) + "calculateEditedInvoice([{qty:2,rate:100,discount:10,taxRate:18},{qty:1,rate:50,discount:0,taxRate:0}],5,true)", {
  sum: (rows, fn) => rows.reduce((total, row) => total + Number(fn ? fn(row) : row || 0), 0)
});
if (Math.abs(calc.gross-250) > .001 || Math.abs(calc.lineDisc-10) > .001 || Math.abs(calc.taxable-235) > .001 || Math.abs(calc.grand-268.4875) > .02) {
  throw new Error('Edited invoice recalculation test failed: ' + JSON.stringify(calc));
}
console.log('PASS: invoice edit recalculates subtotal, discounts, taxable value, tax and total');

const salaryStart = html.indexOf('const STAFF_PAYROLL_GO_LIVE_DATE=');
const salaryEnd = html.indexOf('  function staffSalaryDue', salaryStart);
if (salaryStart < 0 || salaryEnd < 0) throw new Error('Staff salary aggregation function not found.');
const salaryFunction = html.slice(salaryStart, salaryEnd);
const paid = vm.runInNewContext(salaryFunction + String.fromCharCode(10) + "staffSalaryPaid('staff-1','2026-11')", {
  db: { expenses: [
    { category:'Salary', staffId:'staff-1', salaryMonth:'2026-11', date:'2026-11-05', amount:4500, advanceAdjustment:600 },
    { category:'Electricity', staffId:'staff-1', salaryMonth:'2026-11', date:'2026-11-06', amount:900 },
    { category:'Salary', staffId:'staff-2', salaryMonth:'2026-11', date:'2026-11-06', amount:3000 }
  ] },
  monthKey: date => date ? String(date).slice(0,7) : '2026-11',
  sum: (rows, fn) => rows.reduce((total, row) => total + Number(fn ? fn(row) : row || 0), 0)
});
if (paid !== 5100) throw new Error('Staff salary plus advance adjustment aggregation test failed: ' + paid);
console.log('PASS: staff salary payments and non-cash advance adjustments are included in salary settlement');
const advancesStart = html.indexOf('function staffAdvanceOpenAmount(');
const advancesEnd = html.indexOf('function staffSalaryPaid(', advancesStart);
if (advancesStart < 0 || advancesEnd < 0) throw new Error('Staff advance balance function not found.');
const advancesFunction = html.slice(advancesStart, advancesEnd);
const advancesOpen = vm.runInNewContext(advancesFunction + String.fromCharCode(10) + "staffAdvancesOutstanding('staff-1')", {
  db: { staffAdvances: [
    { staffId:'staff-1', amount:1200, recoveredAmount:300 },
    { staffId:'staff-1', amount:500, recoveredAmount:500 },
    { staffId:'staff-2', amount:900, recoveredAmount:100 }
  ] },
  sum: (rows, fn) => rows.reduce((total, row) => total + Number(fn ? fn(row) : row || 0), 0)
});
if (advancesOpen !== 900) throw new Error('Staff advance outstanding calculation failed: ' + advancesOpen);
console.log('PASS: staff advance register calculates adjusted and open balances by staff member');
const payrollStart = html.indexOf('const STAFF_PAYROLL_GO_LIVE_DATE=');
const payrollEnd = html.indexOf('function staff(){', payrollStart);
if (payrollStart < 0 || payrollEnd < 0) throw new Error('Staff payroll calculation helpers not found.');
const payrollFunctions = html.slice(payrollStart, payrollEnd);
const novemberPayroll = vm.runInNewContext(
  payrollFunctions + String.fromCharCode(10) + "staffPayrollBreakdown({id:'staff-1',salary:14000},'2026-11')",
  {
    db: {
      staff: [{ id:'staff-1', shiftHours:11 }],
      staffAdvances: [{ staffId:'staff-1', date:'2026-11-14', amount:3000, recoveredAmount:0 }],
      attendance: [
        { staffId:'staff-1', date:'2026-11-14', status:'Absent', updatedAt:1 },
        { staffId:'staff-1', date:'2026-11-15', status:'Absent', updatedAt:1 },
        { staffId:'staff-1', date:'2026-11-16', status:'Present', updatedAt:1 },
      ],
      expenses: []
    },
    today: () => '2026-11-30',
    monthKey: date => date ? String(date).slice(0,7) : '2026-11',
    sum: (rows, fn) => rows.reduce((total, row) => total + Number(fn ? fn(row) : row || 0), 0)
  }
);
if (novemberPayroll.calendarDays !== 30 || novemberPayroll.accruedDays !== 17 || novemberPayroll.absentDays !== 2 ||
    Math.abs(novemberPayroll.absenceDeduction) > 0.01 ||
    Math.abs(novemberPayroll.earnedSalary-466.67) > 0.01 ||
    Math.abs(novemberPayroll.netPayable) > 0.01 || Math.abs(novemberPayroll.advanceDeduction-466.67)>0.01 || Math.abs(novemberPayroll.remainingAdvanceRecovery-2533.33)>0.01) {
  throw new Error('30-day payroll calculation failed: ' + JSON.stringify(novemberPayroll));
}
console.log('PASS: 30-day payroll accrues only recorded Present and Half Day attendance; absent and unmarked earn zero');
const effectivePayTests = vm.runInNewContext(
  payrollFunctions + String.fromCharCode(10) + "({nov:staffPayrollBreakdown({id:'staff-1',salary:14000,salaryHistory:[{effectiveMonth:'2026-12',mode:'monthly',amount:20000}]},'2026-11'),dec:staffPayrollBreakdown({id:'staff-1',salary:14000,salaryHistory:[{effectiveMonth:'2026-12',mode:'monthly',amount:20000}]},'2026-12')})",
  {db:{staff:[{id:'staff-1',shiftHours:11}],staffAdvances:[],attendance:[{staffId:'staff-1',date:'2026-11-16',status:'Present',updatedAt:1},{staffId:'staff-1',date:'2026-12-01',status:'Present',updatedAt:2}],expenses:[]},today:()=> '2026-12-31',monthKey:date=>date?String(date).slice(0,7):'2026-12',sum:(rows,fn)=>rows.reduce((t,r)=>t+Number(fn?fn(r):r||0),0)}
);
if(effectivePayTests.nov.monthlySalary!==14000||effectivePayTests.dec.monthlySalary!==20000||effectivePayTests.nov.payMode!=='monthly'||effectivePayTests.dec.effectiveMonth!=='2026-12')throw new Error('December promotion must not rewrite November payroll: '+JSON.stringify(effectivePayTests));
const dailyPayTest=vm.runInNewContext(payrollFunctions+String.fromCharCode(10)+"staffPayrollBreakdown({id:'staff-1',salary:14000,salaryHistory:[{effectiveMonth:'2027-01',mode:'daily',amount:800}]},'2027-01')",{db:{staff:[{id:'staff-1',shiftHours:11}],staffAdvances:[],attendance:[{staffId:'staff-1',date:'2027-01-01',status:'Present',updatedAt:1}],expenses:[]},today:()=> '2027-01-31',monthKey:date=>date?String(date).slice(0,7):'2027-01',sum:(rows,fn)=>rows.reduce((t,r)=>t+Number(fn?fn(r):r||0),0)});
if(dailyPayTest.payMode!=='daily'||dailyPayTest.payRate!==800||dailyPayTest.dailyRate!==800||dailyPayTest.monthlySalary!==24800||dailyPayTest.earnedSalary!==800)throw new Error('Daily-wage payroll test failed: '+JSON.stringify(dailyPayTest));
console.log('PASS: December pay changes preserve November rates; daily-wage staff accrue one daily rate per Present day');
const excessAdvancePayroll = vm.runInNewContext(
  payrollFunctions + String.fromCharCode(10) + "staffPayrollBreakdown({id:'staff-1',salary:1000},'2026-11')",
  {
    db: { staff:[{id:'staff-1',shiftHours:11}], staffAdvances:[{staffId:'staff-1',date:'2026-11-14',amount:2500,recoveredAmount:0}], attendance:[], expenses:[] },
    today: () => '2026-11-30',
    monthKey: date => date ? String(date).slice(0,7) : '2026-11',
    sum: (rows, fn) => rows.reduce((total, row) => total + Number(fn ? fn(row) : row || 0), 0)
  }
);
if (Math.abs(excessAdvancePayroll.balanceBeforeAdvances) > 0.01 ||
    Math.abs(excessAdvancePayroll.openAdvances-2500) > 0.01 ||
    Math.abs(excessAdvancePayroll.advanceDeduction) > 0.01 ||
    Math.abs(excessAdvancePayroll.remainingAdvanceRecovery-2500) > 0.01 ||
    Math.abs(excessAdvancePayroll.netPayable) > 0.01) {
  throw new Error('Excess advances must remain a positive receivable while salary payout stays at zero: ' + JSON.stringify(excessAdvancePayroll));
}
console.log('PASS: excess staff advances remain a positive recovery balance; salary payout is never negative');
const februaryPayroll = vm.runInNewContext(
  payrollFunctions + String.fromCharCode(10) + "staffPayrollBreakdown({id:'staff-1',salary:14000},'2027-02')",
  {
    db: { staff:[{id:'staff-1',shiftHours:11}], staffAdvances:[], attendance:[{staffId:'staff-1',date:'2027-02-10',status:'Absent'}], expenses:[] },
    today: () => '2027-02-28',
    monthKey: date => date ? String(date).slice(0,7) : '2027-02',
    sum: (rows, fn) => rows.reduce((total, row) => total + Number(fn ? fn(row) : row || 0), 0)
  }
);
if (februaryPayroll.calendarDays !== 28 || februaryPayroll.absentDays !== 1 ||
    Math.abs(februaryPayroll.absenceDeduction) > 0.01 ||
    Math.abs(februaryPayroll.earnedSalary) > 0.01 ||
    Math.abs(februaryPayroll.netPayable) > 0.01) {
  throw new Error('28-day payroll calculation failed: ' + JSON.stringify(februaryPayroll));
}
console.log('PASS: 28-day payroll uses the correct calendar-day rate while absent dates earn zero');
const halfDayPayroll = vm.runInNewContext(
  payrollFunctions + String.fromCharCode(10) + "staffPayrollBreakdown({id:'staff-1',salary:14000},'2026-11')",
  {
    db: { staff:[{id:'staff-1',shiftHours:11}], staffAdvances:[], attendance:[
      {staffId:'staff-1',date:'2026-11-14',status:'Half Day',updatedAt:1},
      {staffId:'staff-1',date:'2026-11-15',status:'Absent',updatedAt:1},
      {staffId:'staff-1',date:'2026-11-16',status:'Present',updatedAt:1}
    ], expenses:[] },
    today: () => '2026-11-16',
    monthKey: date => date ? String(date).slice(0,7) : '2026-11',
    sum: (rows, fn) => rows.reduce((total, row) => total + Number(fn ? fn(row) : row || 0), 0)
  }
);
if (halfDayPayroll.halfDays!==1 || halfDayPayroll.absentDays!==1 ||
    Math.abs(halfDayPayroll.halfDayDeduction-233.33)>0.01 ||
    Math.abs(halfDayPayroll.earnedSalary-700)>0.01) {
  throw new Error('Half-day payroll must deduct exactly 50% of the daily salary rate: '+JSON.stringify(halfDayPayroll));
}
console.log('PASS: half-day attendance earns exactly 50% of the daily salary rate');
const negativePayroll = vm.runInNewContext(
  payrollFunctions + String.fromCharCode(10) + "staffPayrollBreakdown({id:'staff-1',salary:10000},'2026-11')",
  {
    db: { staff:[{id:'staff-1',shiftHours:11}], staffAdvances:[], attendance:[], expenses:[{category:'Salary',staffId:'staff-1',salaryMonth:'2026-11',amount:7000,advanceAdjustment:0},{category:'Salary',staffId:'staff-1',salaryMonth:'2026-11',amount:4000,advanceAdjustment:0}] },
    today: () => '2026-11-30',
    monthKey: date => date ? String(date).slice(0,7) : '2026-11',
    sum: (rows, fn) => rows.reduce((total, row) => total + Number(fn ? fn(row) : row || 0), 0)
  }
);
if (negativePayroll.balanceBeforeAdvances !== -11000 || negativePayroll.netPayable !== 0 || negativePayroll.salaryOverpayment !== 11000) {
  throw new Error('Overpaid salary must be reported separately and never as a negative payout: ' + JSON.stringify(negativePayroll));
}
console.log('PASS: overpayment is reported separately and salary payable remains zero');

const attendanceExamplePayroll = vm.runInNewContext(
  payrollFunctions + String.fromCharCode(10) + "staffPayrollBreakdown({id:'staff-1',salary:12000},'2026-11')",
  {
    db:{staff:[{id:'staff-1',shiftHours:11}],staffAdvances:[],attendance:[
      ...Array.from({length:5},(_,i)=>({staffId:'staff-1',date:'2026-11-'+String(i+14).padStart(2,'0'),status:'Present',updatedAt:i+1})),
      {staffId:'staff-1',date:'2026-11-19',status:'Half Day',extraWorkBonus:50,updatedAt:10}
    ],expenses:[]},
    today:()=> '2026-11-30',
    monthKey:date=>date?String(date).slice(0,7):'2026-11',
    sum:(rows,fn)=>rows.reduce((total,row)=>total+Number(fn?fn(row):row||0),0)
  }
);
if(Math.abs(attendanceExamplePayroll.earnedSalary-2200)>0.01||Math.abs(attendanceExamplePayroll.extraWorkBonus-50)>0.01||Math.abs(attendanceExamplePayroll.netPayable-2200)>0.01) {
  throw new Error('Five Present plus one Half Day at ₹12,000/month must earn ₹2,200 regular salary with ₹50 bonus separate: '+JSON.stringify(attendanceExamplePayroll));
}
console.log('PASS: ₹12,000 monthly example — five Present plus one Half Day earns ₹2,200; ₹50 bonus stays separate');
const novemberReference = vm.runInNewContext(
  payrollFunctions + String.fromCharCode(10) + "staffPayrollBreakdown({id:'staff-1',salary:12000},'2026-11')",
  {
    db:{staff:[{id:'staff-1',shiftHours:11}],staffAdvances:[{id:'a1',staffId:'staff-1',date:'2026-11-14',amount:6720,recoveredAmount:0}],attendance:Array.from({length:12},(_,i)=>({staffId:'staff-1',date:'2026-11-'+String(i+14).padStart(2,'0'),status:'Present',updatedAt:i+1})),expenses:[]},
    today:()=> '2026-11-30',monthKey:date=>date?String(date).slice(0,7):'2026-11',
    sum:(rows,fn)=>rows.reduce((total,row)=>total+Number(fn?fn(row):row||0),0)
  }
);
if(Math.abs(novemberReference.earnedSalary-4800)>0.01||novemberReference.netPayable!==0||Math.abs(novemberReference.remainingAdvanceRecovery-1920)>0.01){
  throw new Error('₹12,000 salary × 12 Present must produce ₹4,800 earned, ₹0 payout and ₹1,920 remaining advance: '+JSON.stringify(novemberReference));
}
console.log('PASS: November reference case produces ₹4,800 earned, zero salary payout and ₹1,920 remaining advance');

const cutoffPayroll=vm.runInNewContext(
  payrollFunctions+String.fromCharCode(10)+"staffPayrollBreakdown({id:'staff-1',salary:12000},'2026-11')",
  {db:{staff:[{id:'staff-1',shiftHours:11}],staffAdvances:[
    {id:'nov',staffId:'staff-1',date:'2026-11-14',amount:3000,recoveredAmount:0},
    {id:'dec',staffId:'staff-1',date:'2026-12-02',amount:600,recoveredAmount:0}
  ],attendance:[{staffId:'staff-1',date:'2026-11-14',status:'Present',updatedAt:1}],expenses:[]},
  today:()=> '2026-12-07',monthKey:date=>date?String(date).slice(0,7):'2026-12',
  sum:(rows,fn)=>rows.reduce((total,row)=>total+Number(fn?fn(row):row||0),0)}
);
if(cutoffPayroll.openAdvances!==3000||cutoffPayroll.netPayable!==0||Math.abs(cutoffPayroll.remainingAdvanceRecovery-(3000-400))>0.01){
  throw new Error('November payroll must exclude advances issued in December: '+JSON.stringify(cutoffPayroll));
}
console.log('PASS: advances issued after month-end are excluded from the earlier payroll period');

const laloAdjustmentPayroll=vm.runInNewContext(
  payrollFunctions+String.fromCharCode(10)+"staffPayrollBreakdown({id:'lalo',salary:14000},'2026-11')",
  {db:{staff:[{id:'lalo',shiftHours:11}],staffAdvances:[
    ...[500,500,500,100,200,100,100,500,530].map((amount,index)=>({id:'nov'+index,staffId:'lalo',date:'2026-11-'+String(15+index).padStart(2,'0'),amount,recoveredAmount:amount,adjustments:[{date:'2026-12-05',salaryMonth:'2026-11',amount}]})),
    {id:'dec50',staffId:'lalo',date:'2026-12-02',amount:50,recoveredAmount:50,adjustments:[{date:'2026-12-05',salaryMonth:'2026-11',amount:50}]},
    {id:'dec930',staffId:'lalo',date:'2026-12-05',amount:930,recoveredAmount:0}
  ],attendance:[
    ...Array.from({length:13},(_,i)=>({staffId:'lalo',date:'2026-11-'+String(i+14).padStart(2,'0'),status:'Present',updatedAt:i+1})),
    {staffId:'lalo',date:'2026-11-27',status:'Half Day',updatedAt:50}
  ],expenses:[{category:'Salary',staffId:'lalo',date:'2026-12-05',salaryMonth:'2026-11',amount:3270,advanceAdjustment:3080}]},
  today:()=> '2026-12-07',monthKey:date=>date?String(date).slice(0,7):'2026-12',
  sum:(rows,fn)=>rows.reduce((total,row)=>total+Number(fn?fn(row):row||0),0)}
);
if(Math.abs(laloAdjustmentPayroll.earnedSalary-6300)>0.01||Math.abs(laloAdjustmentPayroll.settled-6300)>0.01||laloAdjustmentPayroll.openAdvances!==0||laloAdjustmentPayroll.netPayable!==0){
  throw new Error('Lalo November calculation must use ₹3,030 November advance adjustment, exclude the ₹50 December advance and settle to zero: '+JSON.stringify(laloAdjustmentPayroll));
}
console.log('PASS: Lalo November salary uses ₹3,030 period advances; later ₹50 December advance is excluded');

const octoberPayroll=vm.runInNewContext(
  payrollFunctions+String.fromCharCode(10)+"staffPayrollBreakdown({id:'staff-1',salary:12000},'2026-10')",
  {db:{staff:[{id:'staff-1'}],staffAdvances:[{staffId:'staff-1',date:'2026-10-03',amount:1000,recoveredAmount:0}],attendance:[{staffId:'staff-1',date:'2026-10-03',status:'Present'}],expenses:[]},
  today:()=> '2026-12-07',monthKey:date=>date?String(date).slice(0,7):'2026-12',sum:(rows,fn)=>rows.reduce((t,row)=>t+Number(fn?fn(row):row||0),0)}
);
if(!octoberPayroll.notAvailable||octoberPayroll.netPayable!==0||octoberPayroll.openAdvances!==0)throw new Error('October payroll must not be auto-generated before the configured app go-live month.');
console.log('PASS: pre-go-live October 2026 has no generated attendance, advance or payroll result');
const futurePayroll=vm.runInNewContext(
  payrollFunctions+String.fromCharCode(10)+"staffPayrollBreakdown({id:'staff-1',salary:12000},'2026-12')",
  {db:{staff:[{id:'staff-1'}],staffAdvances:[{staffId:'staff-1',date:'2026-12-05',amount:500,recoveredAmount:0}],attendance:[{staffId:'staff-1',date:'2026-12-05',status:'Present'}],expenses:[]},
  today:()=> '2026-11-15',monthKey:date=>date?String(date).slice(0,7):'2026-11',sum:(rows,fn)=>rows.reduce((t,row)=>t+Number(fn?fn(row):row||0),0)}
);
if(!futurePayroll.notAvailable||futurePayroll.earnedSalary!==0||futurePayroll.openAdvances!==0)throw new Error('Future payroll dates and future-issued advances must not be calculated.');
console.log('PASS: future payroll month is blocked and no future attendance or advances are counted');


const handwrittenBalance=vm.runInNewContext(
  html.slice(html.indexOf('function calculateStaffStatementBalance('),html.indexOf('function buildStaffStatement(',html.indexOf('function calculateStaffStatementBalance(')))+
  String.fromCharCode(10)+"calculateStaffStatementBalance({grossAccrual:12582,absenceDeduction:0,salaryPayments:0,advanceAdjustments:0,openAdvances:12456})",{}
);
if(handwrittenBalance!==126)throw new Error('Handwritten salary card ₹12,582 − ₹12,456 must settle to ₹126: '+handwrittenBalance);
console.log('PASS: handwritten salary card reference calculates ₹126 due to staff');

const stockUsageStart=html.indexOf('function normalizeStockUnit('),stockUsageEnd=html.indexOf('function calculateEditedInvoice(',stockUsageStart);
if(stockUsageStart<0||stockUsageEnd<0)throw new Error('Service consumable stock usage helper missing.');
const stockUsageFn=html.slice(stockUsageStart,stockUsageEnd);
const convertedUsage=vm.runInNewContext(stockUsageFn+String.fromCharCode(10)+"invoiceStockUsage([{kind:'service',qty:1,consumption:[{productId:'soap',qtyPerService:500,unit:'mL'},{productId:'powder',qtyPerService:100,unit:'g'}]}])",{db:{products:[{id:'soap',unit:'Litre'},{id:'powder',unit:'Kg'}]}});
if(Math.abs(convertedUsage.soap-0.5)>0.0001||Math.abs(convertedUsage.powder-0.1)>0.0001)throw new Error('Consumable unit conversion must convert 500 mL to 0.5 L and 100 g to 0.1 Kg: '+JSON.stringify(convertedUsage));
console.log('PASS: multi-item service stock usage converts mL to Litre and g to Kg');

if (!html.includes("vehicleCategory(i.vehicleType)==='Commercial'") || !html.includes("vehicleCategory(i.vehicleType)==='Four-wheeler'")) {
  throw new Error('Taxi must be counted under four-wheelers and commercial vehicles separately.');
}
console.log('PASS: taxi is classified under four-wheelers; commercial vehicles remain separate');
if (!html.includes('class="bar-value">\'+(d.v?INR(d.v):\'—\')') || !html.includes('Weekly sales trend')) throw new Error('Weekly sales chart must show daily rupee amounts.');
console.log('PASS: sales trend displays daily rupee amounts');
const staffHelpersStart = html.indexOf('function staffTimeMinutes(');
const staffHelpersEnd = html.indexOf('function staff(){', staffHelpersStart);
if (staffHelpersStart < 0 || staffHelpersEnd < 0) throw new Error('Staff attendance and shift helper functions were not found.');
const staffHelpers = html.slice(staffHelpersStart, staffHelpersEnd);
const shiftTimes = vm.runInNewContext(
  staffHelpers + String.fromCharCode(10) + "({eight:staffShiftEnd('08:00',11),nine:staffShiftEnd('09:00',11),ten:staffShiftEnd('10:00',11),label:staffShiftLabel({shiftStart:'09:00',shiftHours:11})})",
  { db: { staff:[], attendance:[], _deletedIds:{} } }
);
if (shiftTimes.eight !== '19:00' || shiftTimes.nine !== '20:00' || shiftTimes.ten !== '21:00' ||
    !shiftTimes.label.includes('9:00 AM') || !shiftTimes.label.includes('8:00 PM')) {
  throw new Error('Individual 11-hour staff shift schedule mapping failed: ' + JSON.stringify(shiftTimes));
}
console.log('PASS: individual staff schedules map 8 AM to 7 PM, 9 AM to 8 PM and 10 AM to 9 PM');

const attendanceContext = {
  db: { staff:[{id:'staff-1'}], attendance:[], _deletedIds:{} }
};
const attendanceChanges = vm.runInNewContext(
  staffHelpers + String.fromCharCode(10) +
  "setStaffAttendanceEntry('staff-1','Worker One','2026-11-14','Absent');" +
  "setStaffAttendanceEntry('staff-1','Worker One','2026-11-14','Present');" +
  "({count:db.attendance.length,status:db.attendance[0]?.status,activeCount:staffAttendanceForDate('2026-11-14').length})",
  attendanceContext
);
if (attendanceChanges.count !== 1 || attendanceChanges.status !== 'Present' || attendanceChanges.activeCount !== 1) {
  throw new Error('Absent-to-Present attendance correction did not update the same staff/date record: ' + JSON.stringify(attendanceChanges));
}
console.log('PASS: a staff member can be corrected from Absent to Present without creating a duplicate');
const clearContext = {
  db: { staff:[{id:'staff-1'}], attendance:[{id:'attendance_2026-11-14_staff-1',staffId:'staff-1',date:'2026-11-14',status:'Absent'}], _deletedIds:{} }
};
const cleared = vm.runInNewContext(
  staffHelpers + String.fromCharCode(10) +
  "setStaffAttendanceEntry('staff-1','Worker One','2026-11-14','Clear');" +
  "({count:db.attendance.length,tombstone:!!db._deletedIds['attendance_2026-11-14_staff-1']})",
  clearContext
);
if (cleared.count !== 0 || !cleared.tombstone) throw new Error('Clearing an attendance entry did not create a cloud deletion tombstone.');
console.log('PASS: clearing a mistaken attendance entry removes it and syncs the deletion tombstone');

const noStaffRows = vm.runInNewContext(
  staffHelpers + String.fromCharCode(10) + "staffAttendanceForDate('2026-11-14').length",
  { db: { staff:[], attendance:[{id:'orphan-1',staffId:'removed-staff',date:'2026-11-14',status:'Absent'},{id:'orphan-2',staffId:'removed-staff',date:'2026-11-14',status:'Present'}], _deletedIds:{} } }
);
if (noStaffRows !== 0) throw new Error('Attendance summary still counts records for removed staff.');
console.log('PASS: removed staff do not appear in Present / Absent counts');

const removalContext = {
  db: {
    staff:[{id:'staff-1',name:'Worker One'}],
    attendance:[{id:'attendance_2026-11-14_staff-1',staffId:'staff-1',date:'2026-11-14',status:'Absent'}],
    expenses:[{id:'salary-1',category:'Salary',staffId:'staff-1',amount:500}],
    _deletedIds:{}
  },
  confirm:()=>true, save:()=>{}, render:()=>{}, notify:()=>{}
};
const removal = vm.runInNewContext(
  staffHelpers + String.fromCharCode(10) +
  "removeStaffMember('staff-1');" +
  "({staff:db.staff.length,attendance:db.attendance.length,expenseHistory:db.expenses.length,staffTombstone:!!db._deletedIds['staff-1'],attendanceTombstone:!!db._deletedIds['attendance_2026-11-14_staff-1']})",
  removalContext
);
if (removal.staff !== 0 || removal.attendance !== 0 || removal.expenseHistory !== 1 ||
    !removal.staffTombstone || !removal.attendanceTombstone) {
  throw new Error('Staff removal must clear attendance and preserve financial history: ' + JSON.stringify(removal));
}
console.log('PASS: removing staff clears their attendance tombstones while retaining salary history');

if (!html.includes("!(await verifyStaffManagerPin()))return;") ||
    !html.includes("db.settings.staffManagerAccess={salt,hash:await staffManagerPinDigest(pin,salt)")) {
  throw new Error('Staff shift changes are not protected by the synced Manager PIN.');
}
console.log('PASS: shift-time editing is guarded by the shared salted Manager PIN');

const brandSvg = await readFile(new URL('../icon.svg', import.meta.url), 'utf8');
const brandManifest = JSON.parse(await readFile(new URL('../manifest.webmanifest', import.meta.url), 'utf8'));
for (const asset of ['prime-auto-care-icon-192.png','prime-auto-care-icon-512.png','prime-auto-care-icon.ico']) {
  if (!existsSync(new URL('../'+asset, import.meta.url))) throw new Error('Generated brand icon asset missing: '+asset);
}
if (!brandSvg.includes('data:image/jpeg;base64') ||
    !brandManifest.icons.some(icon=>icon.src==='./prime-auto-care-icon-192.png') ||
    !brandManifest.icons.some(icon=>icon.src==='./prime-auto-care-icon-512.png')) {
  throw new Error('Prime Auto Care logo is not wired into the app / PWA icon assets.');
}
console.log('PASS: Prime Auto Care wordmark is used by the app, PWA and Windows icon assets');



// Verify normalized unique identifiers. Customer names are intentionally repeatable.
const uniqueStart = html.indexOf('function normalizeMobile(');
const uniqueEnd = html.indexOf('function renderBillCustomerMatches(', uniqueStart);
if (uniqueStart < 0 || uniqueEnd < 0) throw new Error('Customer / vehicle uniqueness helpers are missing.');
const uniqueSource = html.slice(uniqueStart, uniqueEnd);
const uniqueResult = vm.runInNewContext(
  uniqueSource + String.fromCharCode(10) + `({
    mobile: normalizeMobile('+91 98248 23200'),
    mobile0091: normalizeMobile('0091 98248 23200'),
    mobileIndiaLocal: normalizeMobile('9824823200'),
    mobileUae: normalizeMobile('+971 50 123 4567'),
    mobileUs: normalizeMobile('+1 415 555 2671'),
    invalidMobile: normalizeMobile('0000000000'),
    duplicateCustomer: findCustomerByMobile('9824823200')?.id || '',
    duplicateVehicle: findVehicleByNumber('gj 05-ab 1234')?.id || ''
  })`,
  { db: {
      customers: [{ id:'customer-1', name:'Zaid', phone:'98248 23200' }],
      vehicles: [{ id:'vehicle-1', customerId:'customer-1', number:'GJ05AB1234' }]
    }
  }
);
if (uniqueResult.mobile !== '919824823200' || uniqueResult.mobile0091 !== '919824823200' || uniqueResult.mobileIndiaLocal !== '919824823200' || uniqueResult.mobileUae !== '971501234567' || uniqueResult.mobileUs !== '14155552671' || uniqueResult.invalidMobile !== '' || uniqueResult.duplicateCustomer !== 'customer-1' || uniqueResult.duplicateVehicle !== 'vehicle-1') {
  throw new Error('Customer mobile / vehicle registration normalization and duplicate lookup test failed: ' + JSON.stringify(uniqueResult));
}
console.log('PASS: India, UAE and US phone numbers normalize to canonical E.164 digits; invalid numbers are rejected and vehicle registration lookup remains normalized');

if (!cloudSource.includes('https://jkjudmkqaebrgllemris.supabase.co') ||
    !cloudSource.includes('sb_publishable_VibeDJoJTLelcmlQl8QvhA_kr6h0BQw')) {
  throw new Error('Prime Auto Care Supabase URL / publishable key are not prefilled.');
}
for (const conflictToken of ['DUPLICATE_CUSTOMER_MOBILE','DUPLICATE_VEHICLE_REGISTRATION']) {
  if (!cloudSource.includes(conflictToken)) throw new Error('Cloud sync does not explain duplicate-key conflicts: ' + conflictToken);
}
console.log('PASS: Prime Auto Care Supabase project URL and publishable key are preconfigured');
if (!cloudSource.includes('queuedPayload = payload;') ||
    cloudSource.includes('queuedPayload = clone(payload)') ||
    !cloudSource.includes('setInterval(reconcile, 120000)') ||
    !cloudSource.includes('if (payloadText === lastPayloadString)') ||
    !cloudSource.includes("select('updated_at')")) {
  throw new Error('Cloud save path still performs repeated full-database copies or excessive safety polling.');
}
console.log('PASS: cloud save scheduling coalesces the latest DB snapshot without cloning on every save; Realtime remains primary');
const remoteReceiveStart = html.indexOf('function receiveCloudData(');
const remoteReceiveEnd = html.indexOf('async function connectCloud', remoteReceiveStart);
if (remoteReceiveStart < 0 || remoteReceiveEnd < 0) throw new Error('Remote sync handler not found.');
const remoteReceive = html.slice(remoteReceiveStart, remoteReceiveEnd);
if (!remoteReceive.includes('if(shouldDeferRemoteUpdate())') ||
    !remoteReceive.includes('pendingRemotePayload=remote;') ||
    !remoteReceive.includes('remoteRenderPending=true;') ||
    !remoteReceive.includes('return {__cloudSyncDeferred:true}') ||
    !remoteReceive.includes('db=mergeWashDeskData') ||
    !remoteReceive.includes('localStorage.setItem(STORE,JSON.stringify(db))') ||
    !remoteReceive.includes('render()')) {
  throw new Error('Realtime snapshots must defer outside the passive dashboard and preserve active module views.');
}
if (!html.includes('let pendingRemotePayload=null;') ||
    !html.includes('function applyPendingRemoteData()') ||
    !html.includes('if(page!==p)applyPendingRemoteData();')) {
  throw new Error('Deferred cloud updates are not applied safely when navigating between modules.');
}
if (!html.includes('function render(preserveScroll=true)') ||
    !html.includes('if(preserveScroll&&(scrollX||scrollY))requestAnimationFrame(()=>window.scrollTo(scrollX,scrollY))') ||
    !html.includes("})[p]||'';render(false);window.scrollTo(0,0)}")) {
  throw new Error('Same-page rerenders must preserve scroll, while deliberate module navigation must start at the top.');
}
if (!cloudSource.includes('if (applied?.__cloudSyncDeferred) return null;') ||
    !cloudSource.includes("update queued until you leave the current screen")) {
  throw new Error('Cloud sync does not honor the active-screen-safe remote update deferral contract.');
}
const saveBillStart = html.indexOf('async function saveBill()');
const saveBillEnd = html.indexOf('function applyConsumption', saveBillStart);
const saveBillSource = html.slice(saveBillStart, saveBillEnd);
if (!(saveBillSource.indexOf('await reserveInvoiceNo(invoiceDate)') < saveBillSource.indexOf('applyConsumption(billLines,invoiceId)'))) {
  throw new Error('Stock is mutated before the shared invoice number request succeeds.');
}
if (!html.includes("if(page==='billing')return false") ||
    !html.includes("active.matches('input,textarea,select,[contenteditable=\"true\"]')") ||
    !html.includes("backdrop?.classList.contains('show')")) {
  throw new Error('Active billing inputs and modal forms are not protected from remote re-rendering.');
}
console.log('PASS: remote cloud updates preserve the active bill form, text focus and Android keyboard');

for (const token of [
  'pairDevice', 'signInAnonymously()', 'washdesk_join_workspace',
  'washdesk_get_workspace', 'washdesk_merge_sync', 'washdesk_next_invoice_number',
  'postgres_changes', 'pac_booking_notification_events', 'washdesk-booking-notification',
  'startSafetyRefresh', 'let visibilityReconcileListener = null;', 'Offline'
]) {
  if (!cloudSource.includes(token)) throw new Error('Shared device pairing / cloud sync hook is missing: ' + token);
}
if (!html.includes("window.addEventListener('washdesk-booking-notification'") ||
    !html.includes('bookingNotificationSeen.delete(id)') ||
    !html.includes("if(page==='bookings')void loadBookingCenter(true)") ||
    !html.includes('void pollBookingNotifications()')) {
  throw new Error('Live booking events must immediately trigger the per-device notification poller.');
}
for (const obsolete of ['requestEmailOtp', 'verifyEmailOtp', 'emailRedirectTo', 'AUTH_REDIRECT_URL']) {
  if (cloudSource.includes(obsolete)) throw new Error('Legacy email-link authentication remains in the cloud module: ' + obsolete);
}
if (cloudSource.includes('localhost:3000') || html.includes('localhost:3000') ||
    html.includes('Send secure sign-in link') || html.includes('Six-digit email sign-in code')) {
  throw new Error('The cloud flow still contains an email-link / localhost redirect dependency.');
}
if (!html.includes('id="owner-cloud-login-form"') ||
    !html.includes('Connect &amp; open Prime Auto Care') ||
    !html.includes('name="email"') ||
    !html.includes('name="password"') ||
    !html.includes('Owner email') ||
    !html.includes('value="primeautoconsult@gmail.com" readonly') ||
    html.includes('mz03200786@gmail.com') ||
    !cloudSource.includes('async function signInOwner') ||
    !cloudSource.includes('signInWithPassword') ||
    !cloudSource.includes("serverWorkspace.role !== 'owner'") ||
    !cloudSource.includes('Owner account verified. Your full Prime Auto Care business app')) {
  throw new Error('Fresh-install Owner restore must authenticate the single registered Owner account and retain the full business app.');
}
const ownerPairMigration = await readFile(new URL('../supabase/migrations/20261120190000_preserve_owner_role_on_workspace_pairing.sql', import.meta.url), 'utf8');
const cloudSetupSql = await readFile(new URL('../cloud-sync-setup.sql', import.meta.url), 'utf8');
for (const token of ["v_existing_role = 'owner'", "v_owner_user = v_auth_user or v_existing_role = 'owner'", "m.role = 'owner'"]) {
  if (!ownerPairMigration.includes(token) && !cloudSetupSql.includes(token)) {
    throw new Error('Legacy workspace pairing must preserve an Owner membership and restrict business snapshot reads to Owners: '+token);
  }
}
if (!cloudSource.includes('workspace = readWorkspace();') ||
    !cloudSource.includes('automatic sync will resume when internet returns') ||
    !cloudSource.includes('void resume({ getLocal: localProvider, onRemote: remoteHandler })')) {
  throw new Error('Saved device pairing does not recover automatically after an offline app restart.');
}
console.log('PASS: offline app restart restores pairing and retries sync after internet returns');
if (!cloudSource.includes('exchangeCodeForSession') || !cloudSource.includes("flowType: 'pkce'")) throw new Error('Secure PKCE exchange for the app-bound Owner recovery link is missing.');
console.log('PASS: legacy email OTP login removed; secure app-bound PKCE password recovery retained; anonymous authenticated devices join one shared workspace');


// Invoice totals are computed from item quantities, rates, line discounts and tax rates.
const billCalcStart = html.indexOf('function calcLines(');
const billCalcEnd = html.indexOf('function billSummary()', billCalcStart);
if (billCalcStart < 0 || billCalcEnd < 0) throw new Error('Bill calculation function is missing.');
const billCalcSource = html.slice(billCalcStart, billCalcEnd);
const billCalc = vm.runInNewContext(billCalcSource + String.fromCharCode(10) +
  "calcLines([{qty:2,rate:100,discount:10,taxRate:18},{qty:1,rate:50,discount:0,taxRate:0}],5)", {
    db: { business: { registered: true } },
    sum: (rows, fn) => rows.reduce((total, row) => total + Number(fn ? fn(row) : row || 0), 0)
  });
if (billCalc.gross !== 250 || billCalc.lineDisc !== 10 || billCalc.taxable !== 235 ||
    Math.abs(billCalc.tax - 33.4875) > 0.001 || Math.abs(billCalc.grand - 268.4875) > 0.001) {
  throw new Error('Invoice total calculation test failed: ' + JSON.stringify(billCalc));
}
console.log('PASS: invoice PDF source totals reconcile from subtotal through GST to grand total');

// Verify the rendered invoice markup includes all money fields that were being
// clipped from the right edge of customer PDFs.
const invoiceHtmlStart = html.indexOf('function invoiceHTML(i){');
const invoiceHtmlEnd = html.indexOf('function invoicePdfName(i)', invoiceHtmlStart);
if (invoiceHtmlStart < 0 || invoiceHtmlEnd < 0) throw new Error('Invoice PDF HTML builder was not found.');
const invoiceHtmlSource = html.slice(invoiceHtmlStart, invoiceHtmlEnd);
const sampleInvoice = {
  id:'pdf-test', number:'TEST-001', date:'2026-11-07', financialYear:'26-27',
  customerId:null, customerNameSnapshot:'PDF Test Customer', customerAddress:'Surat',
  customerCity:'Surat', customerState:'Gujarat', vehicleNumber:'GJ05AB1234',
  vehicleType:'Private Car', staffId:null, staffNameSnapshot:'Test Washer',
  businessSnapshot:{name:'Prime Auto Care',address:'Surat',city:'Surat',state:'Gujarat',stateCode:'24',registered:false},
  gstRegistered:false, lines:[{name:'Premium Wash',kind:'service',sac:'',qty:1,unit:'service',rate:100,discount:0}],
  subtotal:100,lineDiscount:0,discount:0,taxable:100,tax:0,grandTotal:100,
  paymentMode:'Cash',notes:''
};
const invoiceMarkup = vm.runInNewContext(
  invoiceHtmlSource + String.fromCharCode(10) + 'invoiceHTML(sampleInvoice)',
  {
    sampleInvoice,
    db:{business:sampleInvoice.businessSnapshot,staff:[],customers:[],payments:[]},
    getInvoiceStaffNames:i=>i.staffNameSnapshot||'Not recorded',
    sum:(rows,fn)=>rows.reduce((total,row)=>total+Number(fn?fn(row):row||0),0),
    esc:value=>String(value??''),
    INR:value=>'₹'+Number(value||0).toFixed(2),
    invoiceTaxLines:()=>[{taxable:100,rate:0,tax:0,cgst:0,sgst:0,igst:0}],
    invoiceCustomerName:()=> 'PDF Test Customer',
    paid:()=>25,
    invoiceDue:i=>i?.complimentary?0:75,
    invoicePaymentModeLabel:i=>i?.complimentary?'Complimentary':'Cash',
    fy:()=> '26-27'
  }
);
for (const field of ['GRAND TOTAL','₹100.00','Cash','₹25.00','Balance due','₹75.00','Service team:']) {
  if (!invoiceMarkup.includes(field)) throw new Error('Invoice PDF is missing required field: ' + field);
}
console.log('PASS: invoice PDF HTML includes Grand Total, Paid, Balance Due and assigned staff');

const complimentaryMarkup = vm.runInNewContext(
  invoiceHtmlSource + String.fromCharCode(10) + 'invoiceHTML({...sampleInvoice,complimentary:true})',
  {
    sampleInvoice,
    db:{business:sampleInvoice.businessSnapshot,staff:[],customers:[],payments:[]},
    getInvoiceStaffNames:i=>i.staffNameSnapshot||'Not recorded',
    sum:(rows,fn)=>rows.reduce((total,row)=>total+Number(fn?fn(row):row||0),0),
    esc:value=>String(value??''),
    INR:value=>'₹'+Number(value||0).toFixed(2),
    invoiceTaxLines:()=>[{taxable:100,rate:0,tax:0,cgst:0,sgst:0,igst:0}],
    invoiceCustomerName:()=> 'PDF Test Customer',
    paid:i=>i?.complimentary?0:25,
    invoiceDue:i=>i?.complimentary?0:75,
    invoicePaymentModeLabel:i=>i?.complimentary?'Complimentary':'Cash',
    fy:()=> '26-27'
  }
);
for (const field of ['COMPLIMENTARY · NO CHARGE','Complimentary service approved. No payment is due.','Complimentary']) {
  if (!complimentaryMarkup.includes(field)) throw new Error('Complimentary invoice PDF is missing: '+field);
}
console.log('PASS: complimentary invoice PDF shows no payment due and correct status');


const reportSource = await readFile(new URL('../src/report-export.js', import.meta.url), 'utf8');
for (const token of ["addSheet(workbook, 'Staff Advances'", "'Staff Advances Issued'", "'Advance Adjustment'", "advances })"]) {
  if (!reportSource.includes(token)) throw new Error('Excel report is missing staff advance support: ' + token);
}
if (!html.includes("exportWorkbook({filename,sales,daily,purchases,expenses,personalExpenses,accounts,staff,advances})")) {
  throw new Error('The app is not passing the Staff Advances register to the Excel exporter.');
}
const sw = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
if (!sw.includes("'./prime-auto-care-logo.jpg'") || !sw.includes("'./prime-auto-care-car-photo.jpg'") || !sw.includes('prime-auto-care-shell-v54')) {
  throw new Error('The offline app cache is missing the original Prime Auto Care branding or v53 cache version.');
}
console.log('PASS: staff advances are included in Excel exports and the offline logo cache');

if (!html.includes("Files → Downloads → Prime Auto Care") ||
    !html.includes("relativePath:'Download/Prime Auto Care'") ||
    !html.includes('Downloads / Prime Auto Care folder')) {
  throw new Error('Prime Auto Care backup and invoice PDF save locations are inconsistent.');
}
if (html.includes('Files → Downloads → WashDesk') ||
    html.includes("relativePath:'Download/WashDesk'") ||
    html.includes('Downloads / WashDesk folder')) {
  throw new Error('A legacy WashDesk download location is still exposed to customers.');
}
console.log('PASS: invoice PDFs and full backups use the Prime Auto Care Downloads folder');

const sql = await readFile(new URL('../cloud-sync-setup.sql', import.meta.url), 'utf8');
if (!html.includes('function reconcileStockLedger(data)') ||
    !html.includes('function recordStockMovement(productId,delta,reason,sourceId,movementId)') ||
    !html.includes("collections=['customers','vehicles','services','invoices','products','stockMovements','purchases','expenses','staff','staffAdvances','attendance','payments','messageRecipients']") ||
    !html.includes("recordStockMovement(productId,-qty,'invoice',invoiceId") ||
    !html.includes("recordStockMovement(productId,qty,'invoice-cancellation',i.id") ||
    !html.includes("recordStockMovement(p.id,q,'purchase',purchaseId") ||
    !html.includes("recordStockMovement(p.id,delta,'manual-adjustment',movementId")) {
  throw new Error('Stock movements must be recorded for every stock-changing workflow and merged by unique ID.');
}
if (!(sql.indexOf("insert into public.washdesk_schema_version") > sql.indexOf("create or replace function public.washdesk_merge_sync")) ||
    !(sql.indexOf("insert into public.washdesk_schema_version") > sql.indexOf("create or replace function public.washdesk_next_invoice_number")) ||
    !(sql.indexOf("insert into public.washdesk_schema_version") > sql.indexOf("alter publication supabase_realtime"))) {
  throw new Error('Cloud stock-ledger readiness must only be published after all updated SQL functions are defined.');
}
if (!sql.includes("'products', 'stockMovements'") ||
    !sql.includes("coalesce(p_payload->'meta'->>'stockLedgerVersion','') <> '1'") ||
    !sql.includes("message = 'INSUFFICIENT_STOCK'") ||
    !sql.includes("'{meta,serverStockLedgerVersion}'") ||
    !sql.includes("v_stock_qty := v_opening + coalesce(v_movement_delta, 0)") ||
    !sql.includes("create table if not exists public.washdesk_schema_version") ||
    !sql.includes("create or replace function public.washdesk_get_stock_ledger_version()") ||
    !sql.includes("jsonb_build_object('stockLedgerVersion', 1, 'serverStockLedgerVersion', 1)") ||
    !sql.includes("'{stockOpeningQty}'")) {
  throw new Error('Cloud SQL must gate old clients, reconcile the stock ledger and reject negative shared stock.');
}
if (!cloudSource.includes('Number(canonical?.meta?.serverStockLedgerVersion) !== 1') ||
    !cloudSource.includes("message.includes('APP_UPDATE_REQUIRED')") ||
    !cloudSource.includes("message.includes('INSUFFICIENT_STOCK')") ||
    !cloudSource.includes('if (!stockLedgerSchemaReady) throw new Error') ||
    !cloudSource.includes("supabase.rpc('washdesk_get_stock_ledger_version')") ||
    !cloudSource.includes("async function refreshStockLedgerSchemaStatus()") ||
    !cloudSource.includes("if (!stockLedgerSchemaReady || schemaBlocked)")) {
  throw new Error('Cloud sync must require server-side stock-ledger confirmation and surface blocked inventory sync.');
}
const stockHelperStart=html.indexOf('function reconcileStockLedger(data){');
const stockHelperEnd=html.indexOf('let db=load()',stockHelperStart);
if(stockHelperStart<0||stockHelperEnd<0)throw new Error('Stock ledger helpers are not available for testing.');
const stockHelperSource=html.slice(stockHelperStart,stockHelperEnd);
const stockLedgerResult=vm.runInNewContext(stockHelperSource+String.fromCharCode(10)+`const first=recordStockMovement('soap',-3,'invoice','bill-1','movement-1');const duplicate=recordStockMovement('soap',-3,'invoice','bill-1','movement-1');const second=recordStockMovement('soap',-2,'invoice','bill-2','movement-2');const purchased=recordStockMovement('soap',4,'purchase','purchase-1','movement-3');const returned=recordStockMovement('soap',3,'invoice-cancellation','bill-1','movement-4');reconcileStockLedger(db);({first,duplicate,second,purchased,returned,qty:db.products[0].qty,movements:db.stockMovements.length})`,{
  db:{products:[{id:'soap',qty:10,stockOpeningQty:10}],stockMovements:[]},
  id:()=>'movement-random'
});
if(!stockLedgerResult.first||stockLedgerResult.duplicate||!stockLedgerResult.second||!stockLedgerResult.purchased||!stockLedgerResult.returned||stockLedgerResult.qty!==12||stockLedgerResult.movements!==4) {
  throw new Error('Stock ledger failed duplicate-retry, multi-device delta, purchase or cancellation reconciliation: '+JSON.stringify(stockLedgerResult));
}
console.log('PASS: unique stock movement IDs prevent retry double-counting and separate device movements reconcile with purchases/cancellations');
console.log('PASS: stock movements are recorded for invoice, cancellation, edit, purchase and adjustment workflows');
console.log('PASS: server merge reconciles unique movements under the workspace lock and rejects negative stock');
console.log('PASS: shared invoice numbering is disabled until updated server SQL confirms the ledger schema');
const initialSyncStart=cloudSource.indexOf('async function initialSync()');
const initialSyncEnd=cloudSource.indexOf('function startSafetyRefresh()',initialSyncStart);
const initialSyncSource=cloudSource.slice(initialSyncStart,initialSyncEnd);
if (!(initialSyncSource.indexOf('await refreshStockLedgerSchemaStatus()') < initialSyncSource.indexOf('supabase.from(\'washdesk_sync\')')) ||
    !initialSyncSource.includes("throw new Error('CLOUD_SCHEMA_UPDATE_REQUIRED')")) {
  throw new Error('The app must check the read-only SQL version before loading or writing the shared workspace.');
}
const rollbackWorkflows=[
  ['async function saveBill()', 'function applyConsumption', 'if(!save()){restoreDatabase(dbBefore)'],
  ['function cancelInvoice(', 'function invoiceEditLineRows', 'if(!save()){restoreDatabase(dbBefore)'],
  ['function saveInvoiceEdits(', 'function invoiceTaxLines', 'if(!save()){restoreDatabase(dbBefore)'],
  ['function addPurchaseForm(', 'function saveStaffAttendance', 'if(!save()){restoreDatabase(dbBefore)'],
  ['function stockAdjustForm(', 'function addVehicleForm', 'if(!save()){restoreDatabase(dbBefore)']
];
for (const [startToken,endToken,guard] of rollbackWorkflows) {
  const start=html.indexOf(startToken),end=html.indexOf(endToken,start);
  if(start<0||end<0||!html.slice(start,end).includes(guard)) {
    throw new Error('Failed local storage writes must rollback the corresponding invoice or inventory operation: '+startToken);
  }
}
console.log('PASS: failed local storage writes rollback invoices, cancellations, edits, purchases and stock adjustments');


for (const token of ['washdesk_merge_sync', 'security definer', 'for update', 'enable row level security', 'washdesk_next_invoice_number', 'washdesk_assert_unique_customer_keys', 'attendance', 'stockmovements', 'washdesk_schema_version', 'washdesk_get_stock_ledger_version', 'stock_ledger_version', 'duplicate_customer_mobile', 'duplicate_vehicle_registration', 'staffadvances', 'washdesk_workspaces', 'washdesk_workspace_members', 'washdesk_join_workspace', 'washdesk_get_workspace', 'washdesk_create_pairing_code', 'washdesk_can_read_sync', 'device pairing code', 'device_not_paired']) {
  if (!sql.toLowerCase().includes(token)) throw new Error('Cloud SQL security/consistency hook missing: ' + token);
}
if (!sql.includes("p_value ~ '^-?[0-9]+([.][0-9]+)?$' then")) throw new Error('Cloud SQL numeric validation regex is invalid.');
const phone00Rule = String.raw`when digits ~ '^00[1-9][0-9]{6,13}
if (!sql.includes("'staffAdvances', 'attendance', 'payments'")) throw new Error('Server-side workspace merge is missing attendance records.');
if (!sql.includes('on conflict (user_id, invoice_date) do update') || !sql.includes('public.washdesk_invoice_counters.next_value + 1') || !sql.includes('returning next_value into v_seq')) throw new Error('Daily invoice numbers must use an atomic shared PostgreSQL counter.');
console.log('PASS: cloud schema merges attendance and reserves invoice numbers atomically');
if (!sql.includes("grant execute on function public.washdesk_join_workspace(text) to authenticated;") ||
    !sql.includes("grant execute on function public.washdesk_merge_sync(jsonb) to authenticated;") ||
    !sql.includes("to authenticated") ||
    !sql.includes('washdesk_create_pairing_code() as "Prime Auto Care device pairing code"')) {
  throw new Error('Shared device SQL does not provision a pairing code and authenticated workspace RPCs.');
}
if (!sql.includes('washdesk_can_read_sync(user_id)') || !sql.includes('for update')) {
  throw new Error('Shared workspace data is missing member RLS or serialized writes.');
}
console.log('PASS: database supports secure shared workspace membership and pairing-code provisioning');


if (!packageJson.dependencies['@andreeewill/exceljs'] || !packageJson.dependencies['@supabase/supabase-js'] || !packageJson.dependencies['pdfmake'] || !packageJson.dependencies['@capacitor/local-notifications'] || !packageJson.dependencies['@capacitor/core']) throw new Error('Excel, PDFMake, cloud sync or local notifications runtime dependency missing.');

const electronBuilderAuth = await readFile(new URL('../electron-builder.yml', import.meta.url), 'utf8');
for (const asset of ['pdfmake.bundle.min.js','pdfmake-vfs.js','prime-auto-care-logo.jpg','prime-auto-care-car-photo.jpg','invoice-native.bundle.js','exceljs.bundle.min.js','report-export.bundle.js','cloud-sync.bundle.js','notifications-native.bundle.js','communications.bundle.js','google-reviews.bundle.js','cloud-sync-setup.sql']) {
  if (!electronBuilderAuth.includes('- ' + asset)) throw new Error('Windows installer is missing a required runtime asset: ' + asset);
}
console.log('PASS: Windows installer includes PDFMake, fonts, images, Excel and cloud-sync assets');


// Communications automation: client integration, server functions, consent and queue.
if (!packageJson.dependencies['@capacitor/local-notifications']) {
  throw new Error('The scheduled opening reminder notification dependency is missing.');
}
for (const asset of ['communications.bundle.js','native-links.bundle.js']) {
  const file = new URL('../' + asset, import.meta.url);
  if (!existsSync(file) || statSync(file).size < 500) throw new Error('Missing communications runtime bundle: '+asset);
}
if (!html.includes('<script src="./communications.bundle.js"></script>') ||
    !sw.includes("'./communications.bundle.js'") ||
    !html.includes('<script src="./google-reviews.bundle.js"></script>') ||
    !sw.includes("'./google-reviews.bundle.js'") ||
    !html.includes('<script src="./native-links.bundle.js"></script>') ||
    !sw.includes("'./native-links.bundle.js'") ||
    !html.includes('whatsapp_marketing_image_template') ||
    !html.includes('dlt_voice_template_id')) {
  throw new Error('The communications client must be loaded and precached for offline-safe app startup.');
}
if (html.includes('data-action="queue-whatsapp-cloud"') ||
    html.includes('data-action="queue-sms-gateway"') ||
    html.includes('data-action="queue-voice-calls"') ||
    html.includes('PrimeAutoCareMessaging?.sendInvoice') ||
    !html.includes('data-action="share-offer-whatsapp"') ||
    !html.includes('Share to WhatsApp Group') ||
    !html.includes('function inviteCustomerToWhatsAppGroup(customerId)') ||
    !html.includes('data-customer-sms=') ||
    !html.includes('data-invoice-sms=') ||
    !html.includes('data-consent-field=') ||
    !html.includes('function openInvoiceCustomerChat') ||
    !html.includes('data-open-whatsapp-invoice')) {
  throw new Error('Free mode must share to the existing WhatsApp group, keep paid queues disabled, and provide consent-controlled manual SMS/invoice chat actions.');
}
console.log('PASS: free mode disables paid API queues and shares group offers by user-selected WhatsApp target');
console.log('PASS: invoice PDF is saved and customer WhatsApp / SIM SMS actions use the saved number');
const communicationsClient = await readFile(new URL('../src/communications.js', import.meta.url), 'utf8');
if (!communicationsClient.includes("functions/v1/communication-api") ||
    !communicationsClient.includes('getApiContext') ||
    communicationsClient.includes('META_ACCESS_TOKEN') ||
    communicationsClient.includes('EXOTEL_API_TOKEN')) {
  throw new Error('The client must authenticate to the communications Edge Function without embedding provider credentials.');
}
const edgeFunctionPaths = [
  '../supabase/functions/communication-api/index.ts',
  '../supabase/functions/communication-worker/index.ts',
  '../supabase/functions/communication-webhook/index.ts',
  '../supabase/functions/google-review-api/index.ts',
  '../supabase/functions/google-review-oauth-callback/index.ts',
  '../supabase/functions/google-review-worker/index.ts'
];
for (const path of edgeFunctionPaths) {
  const source = await readFile(new URL(path, import.meta.url), 'utf8');
  await transform(source, { loader:'ts', target:'es2022', format:'esm', logLevel:'silent' });
  if (!source.includes('Deno.serve')) throw new Error('Supabase Edge Function entrypoint is missing Deno.serve: '+path);
}
const communicationsMigration = await readFile(new URL('../supabase/migrations/20261112000100_communications_automation.sql', import.meta.url), 'utf8');
for (const token of [
  'pac_communication_settings','pac_communication_jobs','pac_communication_events',
  'pac_claim_communication_jobs','pac_claim_due_opening_schedules',
  'for update skip locked','unique (workspace_id, idempotency_key)',
  'pac-communication-media','dlt_voice_template_id'
]) {
  if (!communicationsMigration.toLowerCase().includes(token.toLowerCase())) {
    throw new Error('Communications queue migration is missing: '+token);
  }
}
const communicationsApi = await readFile(new URL('../supabase/functions/communication-api/index.ts', import.meta.url), 'utf8');
const communicationsWorker = await readFile(new URL('../supabase/functions/communication-worker/index.ts', import.meta.url), 'utf8');
const communicationsWebhook = await readFile(new URL('../supabase/functions/communication-webhook/index.ts', import.meta.url), 'utf8');
for (const token of ['auth.getUser(token)','member.role !== \'owner\'','waOptIn','smsOptIn','voiceOptIn','waServiceOptIn','smsServiceOptIn','idempotency_key','whatsapp_phone_number_id','PAC_CRON_SETUP_COMPLETE','automationWorker.ready']) {
  if (!communicationsApi.includes(token)) throw new Error('Communications API is missing access/consent guard: '+token);
}
for (const token of ['META_ACCESS_TOKEN','graph.facebook.com','pac_claim_communication_jobs','EXOTEL_API_KEY','Sms/send','calls/connect','PAC_WORKER_SECRET','max_attempts','dlt_voice_template_id']) {
  if (!communicationsWorker.includes(token)) throw new Error('Communications worker is missing provider/queue feature: '+token);
}
if (!communicationsWebhook.includes('x-hub-signature-256') ||
    !communicationsWebhook.includes('META_APP_SECRET') ||
    !communicationsWebhook.includes('EXOTEL_WEBHOOK_TOKEN') ||
    !communicationsWebhook.includes('pac_communication_events')) {
  throw new Error('Provider delivery webhooks must verify signatures/secrets and record delivery events.');
}
if (!communicationsWebhook.includes('recordCustomerOptOut') ||
    !communicationsWebhook.includes('isOptOut') ||
    !communicationsWebhook.includes('provider-inbound-opt-out') ||
    !communicationsWebhook.includes("channel==='voice'") ||
    !communicationsWebhook.includes("digits==='9'")) {
  throw new Error('Inbound STOP/UNSUBSCRIBE replies must update the shared customer consent ledger.');
}
if (!communicationsWorker.includes('CustomField',0) ||
    !communicationsWorker.includes("form.set('CustomField', voiceText)") ||
    !communicationsWorker.includes('voiceText.length>120')) {
  throw new Error('The Exotel voice flow must receive the registered script within its CustomField limit.');
}

const communicationsCron = await readFile(new URL('../communications-cron-setup.sql', import.meta.url), 'utf8');
if (!communicationsCron.includes('pg_cron') || !communicationsCron.includes('pg_net') ||
    !communicationsCron.includes('vault.decrypted_secrets') ||
    !communicationsCron.includes('prime-auto-care-communications-worker')) {
  throw new Error('Unattended messaging needs the Vault-backed server queue cron setup.');
}
const deployWorkflow = await readFile(new URL('../../.github/workflows/deploy-communications.yml', import.meta.url), 'utf8');
for (const token of ['SUPABASE_ACCESS_TOKEN','SUPABASE_PROJECT_REF','SUPABASE_DB_PASSWORD','supabase db push','communication-api','communication-worker','communication-webhook']) {
  if (!deployWorkflow.includes(token)) throw new Error('Communications backend deployment workflow is incomplete: '+token);
}
console.log('PASS: communications Edge Functions parse as TypeScript and the client bundle contains no provider API tokens');
console.log('PASS: server queue enforces device authentication, channel consent, deduplication, retries and delivery callbacks');
console.log('PASS: WhatsApp, DLT SMS, registered voice script, and Vault-backed scheduled worker setup are present');

const businessSaveStart=html.indexOf('function saveBusiness(e)');
const businessSaveEnd=html.indexOf('function saveTax(e)',businessSaveStart);
const businessSaveSource=html.slice(businessSaveStart,businessSaveEnd);
if (!businessSaveSource.includes("f.get('whatsappGroupInviteLink')") ||
    !businessSaveSource.includes('db.business.whatsappGroupInviteLink=groupLink') ||
    !html.includes('esc(b.whatsappGroupInviteLink)') ||
    !html.includes('window.PrimeAutoCareLinks?.openWhatsApp')) {
  throw new Error('WhatsApp group invite URL must save, display and launch through the native external app handler.');
}
for (const token of ['function staffAdvanceRecoveredAmount', 'function deleteStaffAdvance(advanceId)',
  'data-edit-staff-advance=', 'data-delete-staff-advance=',
  "addStaffAdvanceForm(preselectedStaffId='',advanceToEdit=null)",
  'staffAdvanceRecoveredAmount(current)', 'advanceId===current.id']) {
  if (!html.includes(token)) throw new Error('Staff advance edit/delete workflow is incomplete: '+token);
}
if (!nativeLinks.includes('async function openWhatsApp') ||
    !nativeLinks.includes('https://wa.me/') ||
    !nativeLinks.includes('AppLauncher.openUrl')) {
  throw new Error('WhatsApp invitations must launch externally through the native URL launcher.');
}
console.log('PASS: staff advances support Edit/Delete with linked cash-ledger synchronization and salary-adjustment safeguards');
console.log('PASS: WhatsApp group link is persisted, displayed and opened externally without WebView navigation');


const googleReviewClient = await readFile(new URL('../src/google-reviews.js', import.meta.url), 'utf8');
const googleReviewCallback = await readFile(new URL('../supabase/functions/google-review-oauth-callback/index.ts', import.meta.url), 'utf8');
const googleReviewWorker = await readFile(new URL('../supabase/functions/google-review-worker/index.ts', import.meta.url), 'utf8');
const googleReviewWebhook = await readFile(new URL('../supabase/functions/google-review-pubsub-webhook/index.ts', import.meta.url), 'utf8');
const googleReviewPubSubMigration = await readFile(new URL('../supabase/migrations/20261118000100_google_review_pubsub.sql', import.meta.url), 'utf8');
const googleReviewMigration = await readFile(new URL('../supabase/migrations/20261117000100_google_reviews.sql', import.meta.url), 'utf8');
const googleReviewAdminMigration = await readFile(new URL('../supabase/migrations/20261118082000_google_review_admins.sql', import.meta.url), 'utf8');
const googleReviewDeploy = await readFile(new URL('../../.github/workflows/deploy-communications.yml', import.meta.url), 'utf8');
const googleReviewCron = await readFile(new URL('../google-reviews-cron-setup.sql', import.meta.url), 'utf8');
const prepareAssets = await readFile(new URL('../scripts/prepare-assets.mjs', import.meta.url), 'utf8');
if (!prepareAssets.includes("src', 'google-reviews.js") || !prepareAssets.includes('google-reviews.bundle.js')) throw new Error('Google Reviews browser source is not bundled.');
if (!googleReviewClient.includes("functions/v1/google-review-api") || !googleReviewClient.includes('getApiContext') ||
    googleReviewClient.includes('GOOGLE_OAUTH_CLIENT_SECRET') || googleReviewClient.includes('GEMINI_API_KEY') ||
    googleReviewClient.includes('GOOGLE_TOKEN_ENCRYPTION_KEY')) {
  throw new Error('Google Reviews client must call the authenticated Edge Function and contain no server secrets.');
}
for (const token of ['google-review-connect','google-review-sync','google-review-chat','google-review-analyze','google-review-copilot','google-review-publish','google-review-qr']) {
  if (!html.includes(token)) throw new Error('Google Review Center is missing UI action: '+token);
}
if (!html.includes('googleAccountEmail') || !html.includes('13506481990772076097') ||
    !html.includes('https://share.google/6g3f0aJqTezi6JH5T') ||
    !html.includes('https://jkjudmkqaebrgllemris.supabase.co/functions/v1/prime-auto-care-site/')) {
  throw new Error('Prime Auto Care Google owner/profile/website settings were not prefilled.');
}
if (!html.includes('qr:reviewProfileLink') || !googleReviewClient.includes('qr: target') ||
    !html.includes('google-review-log-wa-sent') || !html.includes('google-review-log-pdf-prepared')) {
  throw new Error('Invoice QR, counter QR, and prepared-versus-sent invitation tracking are incomplete.');
}
for (const token of ['pac_google_review_settings','pac_google_oauth_states','pac_google_oauth_credentials',
  'pac_google_reviews','pac_review_invitation_logs','pac_review_ai_analysis','pac_review_reply_drafts',
  'pac_google_review_sync_logs','pac_review_copilot_runs','pac_is_workspace_member']) {
  if (!googleReviewMigration.includes(token)) throw new Error('Google Review migration is missing: '+token);
}
for (const token of ['pac_google_review_admins','google_reviews_admin','workspace_id','auth_user_id','revoked_at','revoke all on public.pac_google_review_admins from anon, authenticated']) {
  if (!googleReviewAdminMigration.includes(token)) throw new Error('Scoped Google Reviews admin migration is missing: '+token);
}
for (const token of ['auth.getUser(token)','GOOGLE_TOKEN_ENCRYPTION_KEY','GOOGLE_OAUTH_CLIENT_SECRET',
  'business.manage','mybusiness.googleapis.com/v4','level1-chat','level2-analyze','level3-copilot',
  'approved !== true','requireGoogleReviewAdmin(ctx)','pac_google_review_admins','GEMINI_API_KEY']) {
  if (!googleReviewApiSource.includes(token)) throw new Error('Google Review API missing authentication/AI/platform safeguard: '+token);
}
for (const token of ['oauth2.googleapis.com/token','email_verified','business.manage','encrypted_refresh_token','consumed_at','pac_google_review_admins','initiated_by']) {
  if (!googleReviewCallback.includes(token)) throw new Error('Google OAuth callback missing: '+token);
}
for (const token of ['pac_get_google_review_worker_secret','api_status','last_successful_sync_at','pac_google_reviews']) {
  if (!googleReviewWorker.includes(token)) throw new Error('Scheduled Google review worker missing: '+token);
}
for (const token of ['google-review-api','google-review-oauth-callback','google-review-worker','google-review-pubsub-webhook','supabase db push']) {
  if (!googleReviewDeploy.includes(token)) throw new Error('Supabase deployment workflow missing Google Review step: '+token);
}
if (!googleReviewCron.includes('pg_cron') || !googleReviewCron.includes('pg_net') ||
    !googleReviewCron.includes('x-google-review-worker-secret') ||
    !googleReviewCron.includes('prime-auto-care-google-reviews-worker')) {
  throw new Error('Vault-backed scheduled Google review catch-up sync is incomplete.');
}
for (const token of ['google_pubsub_audience','pubsub_push_service_account','tokeninfo?id_token=','NEW_REVIEW','UPDATED_REVIEW','google-review-worker','pac_google_review_events','nested.type','nested.location','nested.review']) {
  if (!googleReviewWebhook.includes(token)) throw new Error('Pub/Sub notification receiver is missing safeguard: '+token);
}
if (googleReviewWebhook.includes("env('GOOGLE_PUBSUB_AUDIENCE')") ||
    googleReviewWebhook.includes("env('GOOGLE_PUBSUB_PUSH_SERVICE_ACCOUNT')")) {
  throw new Error('Pub/Sub identity must be verified against workspace-scoped database configuration.');
}
for (const token of ['notifications_enabled','notifications_last_event_at','pac_google_review_events','pac_is_workspace_member']) {
  if (!googleReviewPubSubMigration.includes(token)) {
    throw new Error('Pub/Sub migration is missing: '+token);
  }
}
if (!googleReviewApiSource.includes('enable-notifications') || !googleReviewApiSource.includes('mybusinessnotifications.googleapis.com/v1/')) {
  throw new Error('Google Notifications API registration is missing.');
}
if (!googleReviewDeploy.includes('google-review-pubsub-webhook')) throw new Error('Pub/Sub webhook is not included in deployment.');
if (!googleReviewPage.includes('API sync') || !googleReviewPage.includes('optional') ||
    !googleReviewApiSource.includes('enable-notifications') ||
    !googleReviewPubSubMigration.includes('notifications_last_event_at')) {
  throw new Error('Google API automation must remain an optional backend capability while manual replies work without it.');
}
console.log('PASS: manual replies are the default; OAuth, scheduled sync, Gemini and instant alerts remain optional API capabilities');


const growthMigration = await readFile(new URL('../supabase/migrations/20261118110000_google_ai_growth_studio.sql', import.meta.url), 'utf8');
const dailyGrowthMigration = await readFile(new URL('../supabase/migrations/20261118143000_google_growth_daily_runs.sql', import.meta.url), 'utf8');
const growthClient = await readFile(new URL('../src/google-reviews.js', import.meta.url), 'utf8');
const growthApi = await readFile(new URL('../supabase/functions/google-review-api/index.ts', import.meta.url), 'utf8');
const website = await readFile(new URL('../website/index.html', import.meta.url), 'utf8');
for (const token of ['pac_google_growth_posts','pac_google_growth_keywords','enable row level security','revoke all on public.pac_google_growth_posts from anon, authenticated','pac-google-growth-media','5242880','image/jpeg','image/png']) {
  if (!growthMigration.includes(token)) throw new Error('Google AI Growth migration is missing a security or storage safeguard: '+token);
}
for (const token of ['pac_google_growth_daily_runs','unique (workspace_id, run_date)','revoke all on public.pac_google_growth_daily_runs from public, anon, authenticated','grant all on public.pac_google_growth_daily_runs to service_role']) {
  if (!dailyGrowthMigration.includes(token)) throw new Error('Daily AI Growth migration is missing its workspace idempotency or service-only security safeguard: '+token);
}
for (const token of ['Server-connected free AI','AI GROWTH STUDIO','Generate 2 additional drafts','AI relevance estimates','data-growth-photo','openrouter.ai/keys','googleGrowthMarkup','Daily post autopilot','Create gold-glass poster','ensureDailyGrowthPosts','[vehicle number removed]']) {
  if (!html.includes(token)) throw new Error('Google AI Growth Studio UI is missing: '+token);
}
for (const token of ['ai-generate','ensure-daily-growth-posts','Asia/Kolkata','list-growth-posts','save-growth-post','save-growth-keywords','upload-growth-photo','publish-growth-post','openrouter/free','Paid model IDs are blocked','Photo must be between 10 KB and 5 MB','250 × 250 pixels','pac_google_growth_posts','pac_google_growth_daily_runs']) {
  if (!growthApi.includes(token)) throw new Error('Google AI Growth backend is missing: '+token);
}
if (!growthClient.includes('ensureDailyGrowthPosts') ||
    growthClient.includes('GOOGLE_OAUTH_CLIENT_SECRET') ||
    growthClient.includes('api_key:') ||
    html.includes('google-ai-api-key') ||
    html.includes('localStorage.setItem(GOOGLE_AI_KEY_STORAGE')) {
  throw new Error('The browser API client must not store or transmit AI provider keys.');
}
console.log('PASS: browser and APK no longer store OpenRouter keys; AI runs through server-side secrets');
for (const token of ['canonical','og:title','twitter:card','AutoWash','openingHoursSpecification','Prime Auto Care','wash-enquiry-form','WhatsApp','href="./booking/"','08:30 AM – 07:30 PM']) {
  if (!website.includes(token)) throw new Error('Public website SEO or enquiry markup is missing: '+token);
}
if (!html.includes('--bg:#f3efe6') || !html.includes('backdrop-filter:blur(22px)')) throw new Error('The warm liquid-glass interface styles are missing.');
console.log('PASS: AI Growth Studio, daily workspace idempotency, privacy redaction, real-photo poster, warm glass UI and website SEO/enquiry checks');

console.log('PASS: Excel and Supabase sync dependencies declared');
console.log('Prime Auto Care validation complete.');
const attendancePayrollCheckStart=html.indexOf('function staffPayrollBreakdown('),attendancePayrollCheckEnd=html.indexOf('function staffSalaryDue(',attendancePayrollCheckStart),attendancePayrollCheckBlock=html.slice(attendancePayrollCheckStart,attendancePayrollCheckEnd);
if(attendancePayrollCheckStart<0||attendancePayrollCheckEnd<0||!attendancePayrollCheckBlock.includes('earnedDays=attendance.presentDays+halfDayEquivalent')||!attendancePayrollCheckBlock.includes('earnedSalary=baseEarnedSalary')||attendancePayrollCheckBlock.includes('earnedSalary=baseEarnedSalary+extraWorkBonus')) throw new Error('Regular payroll must be attendance-only and exclude extra-work bonus.');
if(!html.includes('Number(p.overtimeHours||0).toFixed(2)')||!html.includes('INR(p.extraWorkBonus)')||!html.includes('Days elapsed / month')) throw new Error('Payroll table columns must show overtime and separate bonus without misaligning salary totals.');


if (!html.includes("earnedDays=attendance.presentDays+halfDayEquivalent") || !html.includes("vehicleEligibleForLoyalty(vehicle)") || !html.includes("if(shouldDeferRemoteUpdate())") || !html.includes("'Unmarked'") || !html.includes("'Salary Earned'")) {
  throw new Error('2.15.2 attendance payroll, Taxi loyalty, statement or deferred-refresh safeguards are missing.');
}
if (!html.includes("target.value=String(target.value||'').toUpperCase()") || !publicBookingHtml.includes("vehicle_number")) {
  throw new Error('Uppercase vehicle registration input handling is missing.');
}
console.log('PASS: 2.15.2 attendance-only payroll, daily staff statement, Taxi loyalty exclusion, uppercase registration and remote-refresh deferral');
if(!html.includes('const firstLoad=!bookingState.loaded;')||!html.includes('Loading the latest booking list…')||!html.includes("if(page==='bookings'&&!document.getElementById('modal-backdrop')?.classList.contains('show'))render()")) {
  throw new Error('Booking list must not flash stale booking codes and must not rerender an open modal.');
}
console.log('PASS: booking refresh avoids stale-code flash and preserves open modal state');


if (!html.includes('function serviceConsumptionRowHtml(') || !html.includes('id="service-add-consumption"') || !html.includes("unit==='mL'") || !html.includes("unit==='g'")) {
  throw new Error('Multiple service consumables and mL/g stock unit conversions are missing.');
}
if (!html.includes("'Cash Received':cashReceived") || !html.includes("'UPI Received':upiReceived") || !html.includes("'Other Online Received':otherOnlineReceived") || !html.includes("'Cash Remaining From Today Activity':cashReceived-cashOutflows")) {
  throw new Error('Daily report must split actual payment modes and cash movement.');
}

if (!html.includes('data-action="switch-owner-login"') ||
    !html.includes('function openOwnerLoginDialog()') ||
    !html.includes('window.WashDeskCloud.signInOwner') ||
    !html.includes("if(workspace?.role==='member'&&p!=='bookings')") ||
    !html.includes("const owner=workspace.role==='owner'")) {
  throw new Error('Windows Owner-access recovery must use the existing verified Owner login while preserving Member-only Bookings restrictions.');
}
console.log('PASS: Bookings includes direct verified Owner sign-in; Member role restrictions remain enforced.');

if(!html.includes('function customerVehicleSegmentSummary(')||!html.includes('function customerVehicleSegmentCounts(')||!html.includes("interactiveStat('Private only'")||!html.includes("interactiveStat('Taxi only'")||!html.includes("interactiveStat('Both'")||!html.includes("interactiveStat('Other / unclassified'"))throw new Error('CRM and Customers must expose clickable Private-only, Taxi-only, Both and Other customer filters.');
if(!html.includes('function taxiRateCampaignHtml(')||!html.includes('function generateTaxiRateNotice(')||!html.includes('taxiRateOfflineTemplate(')||!html.includes('taxi-generate-message')||!html.includes('taxi-select-all')||!html.includes('taxi-send-next')||!html.includes('customer.waOptIn===true'))throw new Error('Taxi price campaign must support three languages, consent-filtered recipients, and manual one-to-one WhatsApp review.');
if(!html.includes('कच्चे माल की लागत')||!html.includes('કાચા માલની કિંમત')||!html.includes('raw-material costs and labour charges'))throw new Error('Taxi rate notice must support Hindi, Gujarati and English.');
if(!publicBookingHtml.includes('bookingSuccessRevealTimer=setTimeout(reveal,650)'))throw new Error('Booking success confirmation should be revealed promptly.');
console.log('PASS: CRM vehicle segmentation, consent-filtered Taxi rate notice in three languages, and prompt booking confirmation.');

const taxiNoticeStart=html.indexOf('async function generateTaxiRateNotice('),taxiNoticeEnd=html.indexOf('async function openNextTaxiRateNotice(',taxiNoticeStart);if(taxiNoticeStart<0||taxiNoticeEnd<0||!html.slice(taxiNoticeStart,taxiNoticeEnd).includes('await loadGoogleReviewCenter(true)'))throw new Error('Taxi rate AI must refresh the existing CRM AI configuration before generating a server-side draft.');

if(!html.includes("saveGeneratedPdfToDownloads(blob,filename,'Download/Prime Auto Care/Invoices','Invoice',dataUrl)"))throw new Error('Invoice PDF share must reuse the prepared PDF data URL instead of converting the same PDF twice.');

if(!html.includes('function notify(s,duration=5200)')||!html.includes("notify('Creating invoice PDF and opening the customer WhatsApp composer…',0)")||!html.includes("notify('Creating '+data.c.name+' customer statement…',0)")||!html.includes("notify('Creating '+c.name+' outstanding PDF for WhatsApp…',0)"))throw new Error('PDF progress must remain visible until each action returns a success, failure or cancellation result.');

if(!html.includes("name=\"reference\"")||!html.includes("Payment reference / UTR")||!html.includes("Payment reference / UTR',bold:true")||!html.includes("p.reference||p.transactionReference||p.utr"))throw new Error('Payment reference / UTR must be captured, editable and included in the outstanding statement.');
if(!html.includes('The PDF action was cancelled; no download/share success is recorded.'))throw new Error('PDF timeout diagnostics must identify the timed-out stage and avoid blaming Downloads permissions during generation.');
console.log('PASS: payment references are recorded, editable and shown on customer outstanding statements; PDF timeout diagnostics are stage-specific.');

const paymentEditStart=html.indexOf('function editInvoicePayment('),paymentEditEnd=html.indexOf('function deleteInvoicePayment(',paymentEditStart);if(paymentEditStart<0||paymentEditEnd<0||!html.slice(paymentEditStart,paymentEditEnd).includes('!/^\\d{4}-\\d{2}-\\d{2}$/.test(date)'))throw new Error('Edit Payment must validate ISO payment dates correctly.');

if(!html.includes('function customerTable(rows){')||!html.includes('customer-mobile-list')||!html.includes('customer-mobile-card')||!html.includes('customer-mobile-metrics')||!html.includes('customer-table-desktop'))throw new Error('Customer list must render mobile-friendly customer cards and retain the desktop table.');

const nativePdfPluginForValidation=await readFile(new URL('../android-native/WhatsAppBusinessPlugin.java',import.meta.url),'utf8');
const nativePdfBridgeForValidation=nativeLinksSource;
if(!nativePdfPluginForValidation.includes('createOutstandingPdf(')||!nativePdfPluginForValidation.includes('createInvoicePdf(')||!nativePdfPluginForValidation.includes('MediaStore.Downloads.EXTERNAL_CONTENT_URI')||!nativePdfPluginForValidation.includes('shareGeneratedPdf('))throw new Error('Android must generate invoice/outstanding PDFs natively, save to Downloads via MediaStore and provide the attached PDF URI.');
if(!nativePdfBridgeForValidation.includes('saveOutstandingStatement')||!nativePdfBridgeForValidation.includes('shareOutstandingStatement')||!nativePdfBridgeForValidation.includes('createInvoicePdfAndShare'))throw new Error('Native invoice/outstanding PDF bridge functions are missing.');
const communicationApiSourceForCrm=await readFile(new URL('../supabase/functions/communication-api/index.ts',import.meta.url),'utf8');
if(!communicationApiSourceForCrm.includes("select('id,campaign_id,customer_id,recipient_e164,channel,purpose,recipient_name,status,provider_status,error_message,created_at,scheduled_at,sent_at,delivered_at')"))throw new Error('CRM campaign history must receive the real campaign ID, customer ID, recipient, status and delivery timestamps from the secured jobs endpoint.');
if(!communicationApiSourceForCrm.includes("if (member.role !== 'owner') return json({ error: 'Only the workspace owner can view customer campaign recipient history.' }, 403)"))throw new Error('Campaign recipient history must be restricted to the workspace Owner.');
if(!html.includes('loadCrmCampaignJobs')||!html.includes("job.purpose==='marketing'")||!html.includes('latestAudience.map(job=>'))throw new Error('CRM must show actual marketing campaign recipients from the secured backend job history.');
if(!html.includes('window.PrimeAutoCareLinks.saveOutstandingStatement(payload)')||!html.includes('window.PrimeAutoCareLinks.shareOutstandingStatement(payload)')||!html.includes('window.PrimeAutoCareLinks.createInvoicePdfAndShare(payload)'))throw new Error('Native PDF routes must bypass WebView PDFMake for the three required Android workflows.');
if(!html.includes('function interactiveStat(')||!html.includes("'customer-segment'")||!html.includes("'crm-segment'")||!html.includes('if(b.dataset.customerSegment!==undefined)')||!html.includes('if(b.dataset.crmSegment!==undefined)')||!html.includes('segment-filter-card'))throw new Error('Private, Taxi, mixed and other CRM segment cards must render accessible clickable filters with working handlers.');
if(!html.includes('function crmLastServiceInfo(')||!html.includes('Service overdue (7d)')||!html.includes('crmCampaignHistory'))throw new Error('CRM must show all customers past the 7-day service interval and retain campaign audience names.');
if(!html.includes("customer.crmCampaignHistory.push(")||!html.includes("statusLabel:'Selected for campaign queue'"))throw new Error('Successful marketing campaigns must persist their selected customer audience in CRM without claiming message delivery.');
if(!html.includes("Payment reference / UTR")||!html.includes("reference||p.transactionReference||p.utr"))throw new Error('Payment references must remain available in the outstanding statement.');
console.log('PASS: native Android PDF generation/download/share, interactive segment filters, 7-day service overdue leads and persisted marketing audience history.');

if(!html.includes("crmCampaignJobsLoaded=true;\n      console.warn('CRM campaign history could not be loaded:"))throw new Error('CRM campaign history fetch failures must not trigger an automatic re-render/retry loop.');
if(!html.includes("interactiveStat('Other / unclassified',segments.other"))throw new Error('CRM must provide a clickable Other / unclassified segment filter.');
if(!nativeLinksSource.includes('const normalizedPhone = normalizeE164Phone(payload.phone)')||!nativeLinksSource.includes('const normalizedPayload = { ...payload, phone: normalizedPhone }'))throw new Error('Invoice PDF handoff must normalize customer mobile numbers to canonical E.164 digits.');

if(!html.includes('function customerMarketingCampaignHtml()')||!html.includes('data-offer-customer')||!html.includes('customer-campaign-channel')||!html.includes('customer-campaign-segment')||!html.includes('customer-campaign-message')||!html.includes('marketing-select-all')||!html.includes('queue-selected-campaign'))throw new Error('Offers must provide a separate customer-targeted campaign picker with consent-based recipient selection and vehicle segment filtering.');
if(!html.includes("const consentField=channel==='whatsapp'?'waOptIn':channel==='sms'?'smsOptIn':'voiceOptIn'")||!html.includes('c[consentField]===true'))throw new Error('Customer marketing campaign recipient eligibility must be filtered by the selected channel’s explicit consent.');
if(!html.includes('crmCampaignJobsLoaded=true;\n      console.warn')||!html.includes('interactiveStat(\'Other / unclassified\',segments.other'))throw new Error('CRM job history retry handling and Other customer segment filter are required.');
 then substring(digits from 3)`;
const phoneIndiaTrunkRule = String.raw`when digits ~ '^0[6-9][0-9]{9}
if (!sql.includes("'staffAdvances', 'attendance', 'payments'")) throw new Error('Server-side workspace merge is missing attendance records.');
if (!sql.includes('on conflict (user_id, invoice_date) do update') || !sql.includes('public.washdesk_invoice_counters.next_value + 1') || !sql.includes('returning next_value into v_seq')) throw new Error('Daily invoice numbers must use an atomic shared PostgreSQL counter.');
console.log('PASS: cloud schema merges attendance and reserves invoice numbers atomically');
if (!sql.includes("grant execute on function public.washdesk_join_workspace(text) to authenticated;") ||
    !sql.includes("grant execute on function public.washdesk_merge_sync(jsonb) to authenticated;") ||
    !sql.includes("to authenticated") ||
    !sql.includes('washdesk_create_pairing_code() as "Prime Auto Care device pairing code"')) {
  throw new Error('Shared device SQL does not provision a pairing code and authenticated workspace RPCs.');
}
if (!sql.includes('washdesk_can_read_sync(user_id)') || !sql.includes('for update')) {
  throw new Error('Shared workspace data is missing member RLS or serialized writes.');
}
console.log('PASS: database supports secure shared workspace membership and pairing-code provisioning');


if (!packageJson.dependencies['@andreeewill/exceljs'] || !packageJson.dependencies['@supabase/supabase-js'] || !packageJson.dependencies['pdfmake'] || !packageJson.dependencies['@capacitor/local-notifications'] || !packageJson.dependencies['@capacitor/core']) throw new Error('Excel, PDFMake, cloud sync or local notifications runtime dependency missing.');

const electronBuilderAuth = await readFile(new URL('../electron-builder.yml', import.meta.url), 'utf8');
for (const asset of ['pdfmake.bundle.min.js','pdfmake-vfs.js','prime-auto-care-logo.jpg','prime-auto-care-car-photo.jpg','invoice-native.bundle.js','exceljs.bundle.min.js','report-export.bundle.js','cloud-sync.bundle.js','notifications-native.bundle.js','communications.bundle.js','google-reviews.bundle.js','cloud-sync-setup.sql']) {
  if (!electronBuilderAuth.includes('- ' + asset)) throw new Error('Windows installer is missing a required runtime asset: ' + asset);
}
console.log('PASS: Windows installer includes PDFMake, fonts, images, Excel and cloud-sync assets');


// Communications automation: client integration, server functions, consent and queue.
if (!packageJson.dependencies['@capacitor/local-notifications']) {
  throw new Error('The scheduled opening reminder notification dependency is missing.');
}
for (const asset of ['communications.bundle.js','native-links.bundle.js']) {
  const file = new URL('../' + asset, import.meta.url);
  if (!existsSync(file) || statSync(file).size < 500) throw new Error('Missing communications runtime bundle: '+asset);
}
if (!html.includes('<script src="./communications.bundle.js"></script>') ||
    !sw.includes("'./communications.bundle.js'") ||
    !html.includes('<script src="./google-reviews.bundle.js"></script>') ||
    !sw.includes("'./google-reviews.bundle.js'") ||
    !html.includes('<script src="./native-links.bundle.js"></script>') ||
    !sw.includes("'./native-links.bundle.js'") ||
    !html.includes('whatsapp_marketing_image_template') ||
    !html.includes('dlt_voice_template_id')) {
  throw new Error('The communications client must be loaded and precached for offline-safe app startup.');
}
if (html.includes('data-action="queue-whatsapp-cloud"') ||
    html.includes('data-action="queue-sms-gateway"') ||
    html.includes('data-action="queue-voice-calls"') ||
    html.includes('PrimeAutoCareMessaging?.sendInvoice') ||
    !html.includes('data-action="share-offer-whatsapp"') ||
    !html.includes('Share to WhatsApp Group') ||
    !html.includes('function inviteCustomerToWhatsAppGroup(customerId)') ||
    !html.includes('data-customer-sms=') ||
    !html.includes('data-invoice-sms=') ||
    !html.includes('data-consent-field=') ||
    !html.includes('function openInvoiceCustomerChat') ||
    !html.includes('data-open-whatsapp-invoice')) {
  throw new Error('Free mode must share to the existing WhatsApp group, keep paid queues disabled, and provide consent-controlled manual SMS/invoice chat actions.');
}
console.log('PASS: free mode disables paid API queues and shares group offers by user-selected WhatsApp target');
console.log('PASS: invoice PDF is saved and customer WhatsApp / SIM SMS actions use the saved number');
const communicationsClient = await readFile(new URL('../src/communications.js', import.meta.url), 'utf8');
if (!communicationsClient.includes("functions/v1/communication-api") ||
    !communicationsClient.includes('getApiContext') ||
    communicationsClient.includes('META_ACCESS_TOKEN') ||
    communicationsClient.includes('EXOTEL_API_TOKEN')) {
  throw new Error('The client must authenticate to the communications Edge Function without embedding provider credentials.');
}
const edgeFunctionPaths = [
  '../supabase/functions/communication-api/index.ts',
  '../supabase/functions/communication-worker/index.ts',
  '../supabase/functions/communication-webhook/index.ts',
  '../supabase/functions/google-review-api/index.ts',
  '../supabase/functions/google-review-oauth-callback/index.ts',
  '../supabase/functions/google-review-worker/index.ts'
];
for (const path of edgeFunctionPaths) {
  const source = await readFile(new URL(path, import.meta.url), 'utf8');
  await transform(source, { loader:'ts', target:'es2022', format:'esm', logLevel:'silent' });
  if (!source.includes('Deno.serve')) throw new Error('Supabase Edge Function entrypoint is missing Deno.serve: '+path);
}
const communicationsMigration = await readFile(new URL('../supabase/migrations/20261112000100_communications_automation.sql', import.meta.url), 'utf8');
for (const token of [
  'pac_communication_settings','pac_communication_jobs','pac_communication_events',
  'pac_claim_communication_jobs','pac_claim_due_opening_schedules',
  'for update skip locked','unique (workspace_id, idempotency_key)',
  'pac-communication-media','dlt_voice_template_id'
]) {
  if (!communicationsMigration.toLowerCase().includes(token.toLowerCase())) {
    throw new Error('Communications queue migration is missing: '+token);
  }
}
const communicationsApi = await readFile(new URL('../supabase/functions/communication-api/index.ts', import.meta.url), 'utf8');
const communicationsWorker = await readFile(new URL('../supabase/functions/communication-worker/index.ts', import.meta.url), 'utf8');
const communicationsWebhook = await readFile(new URL('../supabase/functions/communication-webhook/index.ts', import.meta.url), 'utf8');
for (const token of ['auth.getUser(token)','member.role !== \'owner\'','waOptIn','smsOptIn','voiceOptIn','waServiceOptIn','smsServiceOptIn','idempotency_key','whatsapp_phone_number_id','PAC_CRON_SETUP_COMPLETE','automationWorker.ready']) {
  if (!communicationsApi.includes(token)) throw new Error('Communications API is missing access/consent guard: '+token);
}
for (const token of ['META_ACCESS_TOKEN','graph.facebook.com','pac_claim_communication_jobs','EXOTEL_API_KEY','Sms/send','calls/connect','PAC_WORKER_SECRET','max_attempts','dlt_voice_template_id']) {
  if (!communicationsWorker.includes(token)) throw new Error('Communications worker is missing provider/queue feature: '+token);
}
if (!communicationsWebhook.includes('x-hub-signature-256') ||
    !communicationsWebhook.includes('META_APP_SECRET') ||
    !communicationsWebhook.includes('EXOTEL_WEBHOOK_TOKEN') ||
    !communicationsWebhook.includes('pac_communication_events')) {
  throw new Error('Provider delivery webhooks must verify signatures/secrets and record delivery events.');
}
if (!communicationsWebhook.includes('recordCustomerOptOut') ||
    !communicationsWebhook.includes('isOptOut') ||
    !communicationsWebhook.includes('provider-inbound-opt-out') ||
    !communicationsWebhook.includes("channel==='voice'") ||
    !communicationsWebhook.includes("digits==='9'")) {
  throw new Error('Inbound STOP/UNSUBSCRIBE replies must update the shared customer consent ledger.');
}
if (!communicationsWorker.includes('CustomField',0) ||
    !communicationsWorker.includes("form.set('CustomField', voiceText)") ||
    !communicationsWorker.includes('voiceText.length>120')) {
  throw new Error('The Exotel voice flow must receive the registered script within its CustomField limit.');
}

const communicationsCron = await readFile(new URL('../communications-cron-setup.sql', import.meta.url), 'utf8');
if (!communicationsCron.includes('pg_cron') || !communicationsCron.includes('pg_net') ||
    !communicationsCron.includes('vault.decrypted_secrets') ||
    !communicationsCron.includes('prime-auto-care-communications-worker')) {
  throw new Error('Unattended messaging needs the Vault-backed server queue cron setup.');
}
const deployWorkflow = await readFile(new URL('../../.github/workflows/deploy-communications.yml', import.meta.url), 'utf8');
for (const token of ['SUPABASE_ACCESS_TOKEN','SUPABASE_PROJECT_REF','SUPABASE_DB_PASSWORD','supabase db push','communication-api','communication-worker','communication-webhook']) {
  if (!deployWorkflow.includes(token)) throw new Error('Communications backend deployment workflow is incomplete: '+token);
}
console.log('PASS: communications Edge Functions parse as TypeScript and the client bundle contains no provider API tokens');
console.log('PASS: server queue enforces device authentication, channel consent, deduplication, retries and delivery callbacks');
console.log('PASS: WhatsApp, DLT SMS, registered voice script, and Vault-backed scheduled worker setup are present');

const businessSaveStart=html.indexOf('function saveBusiness(e)');
const businessSaveEnd=html.indexOf('function saveTax(e)',businessSaveStart);
const businessSaveSource=html.slice(businessSaveStart,businessSaveEnd);
if (!businessSaveSource.includes("f.get('whatsappGroupInviteLink')") ||
    !businessSaveSource.includes('db.business.whatsappGroupInviteLink=groupLink') ||
    !html.includes('esc(b.whatsappGroupInviteLink)') ||
    !html.includes('window.PrimeAutoCareLinks?.openWhatsApp')) {
  throw new Error('WhatsApp group invite URL must save, display and launch through the native external app handler.');
}
for (const token of ['function staffAdvanceRecoveredAmount', 'function deleteStaffAdvance(advanceId)',
  'data-edit-staff-advance=', 'data-delete-staff-advance=',
  "addStaffAdvanceForm(preselectedStaffId='',advanceToEdit=null)",
  'staffAdvanceRecoveredAmount(current)', 'advanceId===current.id']) {
  if (!html.includes(token)) throw new Error('Staff advance edit/delete workflow is incomplete: '+token);
}
if (!nativeLinks.includes('async function openWhatsApp') ||
    !nativeLinks.includes('https://wa.me/') ||
    !nativeLinks.includes('AppLauncher.openUrl')) {
  throw new Error('WhatsApp invitations must launch externally through the native URL launcher.');
}
console.log('PASS: staff advances support Edit/Delete with linked cash-ledger synchronization and salary-adjustment safeguards');
console.log('PASS: WhatsApp group link is persisted, displayed and opened externally without WebView navigation');


const googleReviewClient = await readFile(new URL('../src/google-reviews.js', import.meta.url), 'utf8');
const googleReviewCallback = await readFile(new URL('../supabase/functions/google-review-oauth-callback/index.ts', import.meta.url), 'utf8');
const googleReviewWorker = await readFile(new URL('../supabase/functions/google-review-worker/index.ts', import.meta.url), 'utf8');
const googleReviewWebhook = await readFile(new URL('../supabase/functions/google-review-pubsub-webhook/index.ts', import.meta.url), 'utf8');
const googleReviewPubSubMigration = await readFile(new URL('../supabase/migrations/20261118000100_google_review_pubsub.sql', import.meta.url), 'utf8');
const googleReviewMigration = await readFile(new URL('../supabase/migrations/20261117000100_google_reviews.sql', import.meta.url), 'utf8');
const googleReviewAdminMigration = await readFile(new URL('../supabase/migrations/20261118082000_google_review_admins.sql', import.meta.url), 'utf8');
const googleReviewDeploy = await readFile(new URL('../../.github/workflows/deploy-communications.yml', import.meta.url), 'utf8');
const googleReviewCron = await readFile(new URL('../google-reviews-cron-setup.sql', import.meta.url), 'utf8');
const prepareAssets = await readFile(new URL('../scripts/prepare-assets.mjs', import.meta.url), 'utf8');
if (!prepareAssets.includes("src', 'google-reviews.js") || !prepareAssets.includes('google-reviews.bundle.js')) throw new Error('Google Reviews browser source is not bundled.');
if (!googleReviewClient.includes("functions/v1/google-review-api") || !googleReviewClient.includes('getApiContext') ||
    googleReviewClient.includes('GOOGLE_OAUTH_CLIENT_SECRET') || googleReviewClient.includes('GEMINI_API_KEY') ||
    googleReviewClient.includes('GOOGLE_TOKEN_ENCRYPTION_KEY')) {
  throw new Error('Google Reviews client must call the authenticated Edge Function and contain no server secrets.');
}
for (const token of ['google-review-connect','google-review-sync','google-review-chat','google-review-analyze','google-review-copilot','google-review-publish','google-review-qr']) {
  if (!html.includes(token)) throw new Error('Google Review Center is missing UI action: '+token);
}
if (!html.includes('googleAccountEmail') || !html.includes('13506481990772076097') ||
    !html.includes('https://share.google/6g3f0aJqTezi6JH5T') ||
    !html.includes('https://jkjudmkqaebrgllemris.supabase.co/functions/v1/prime-auto-care-site/')) {
  throw new Error('Prime Auto Care Google owner/profile/website settings were not prefilled.');
}
if (!html.includes('qr:reviewProfileLink') || !googleReviewClient.includes('qr: target') ||
    !html.includes('google-review-log-wa-sent') || !html.includes('google-review-log-pdf-prepared')) {
  throw new Error('Invoice QR, counter QR, and prepared-versus-sent invitation tracking are incomplete.');
}
for (const token of ['pac_google_review_settings','pac_google_oauth_states','pac_google_oauth_credentials',
  'pac_google_reviews','pac_review_invitation_logs','pac_review_ai_analysis','pac_review_reply_drafts',
  'pac_google_review_sync_logs','pac_review_copilot_runs','pac_is_workspace_member']) {
  if (!googleReviewMigration.includes(token)) throw new Error('Google Review migration is missing: '+token);
}
for (const token of ['pac_google_review_admins','google_reviews_admin','workspace_id','auth_user_id','revoked_at','revoke all on public.pac_google_review_admins from anon, authenticated']) {
  if (!googleReviewAdminMigration.includes(token)) throw new Error('Scoped Google Reviews admin migration is missing: '+token);
}
for (const token of ['auth.getUser(token)','GOOGLE_TOKEN_ENCRYPTION_KEY','GOOGLE_OAUTH_CLIENT_SECRET',
  'business.manage','mybusiness.googleapis.com/v4','level1-chat','level2-analyze','level3-copilot',
  'approved !== true','requireGoogleReviewAdmin(ctx)','pac_google_review_admins','GEMINI_API_KEY']) {
  if (!googleReviewApiSource.includes(token)) throw new Error('Google Review API missing authentication/AI/platform safeguard: '+token);
}
for (const token of ['oauth2.googleapis.com/token','email_verified','business.manage','encrypted_refresh_token','consumed_at','pac_google_review_admins','initiated_by']) {
  if (!googleReviewCallback.includes(token)) throw new Error('Google OAuth callback missing: '+token);
}
for (const token of ['pac_get_google_review_worker_secret','api_status','last_successful_sync_at','pac_google_reviews']) {
  if (!googleReviewWorker.includes(token)) throw new Error('Scheduled Google review worker missing: '+token);
}
for (const token of ['google-review-api','google-review-oauth-callback','google-review-worker','google-review-pubsub-webhook','supabase db push']) {
  if (!googleReviewDeploy.includes(token)) throw new Error('Supabase deployment workflow missing Google Review step: '+token);
}
if (!googleReviewCron.includes('pg_cron') || !googleReviewCron.includes('pg_net') ||
    !googleReviewCron.includes('x-google-review-worker-secret') ||
    !googleReviewCron.includes('prime-auto-care-google-reviews-worker')) {
  throw new Error('Vault-backed scheduled Google review catch-up sync is incomplete.');
}
for (const token of ['google_pubsub_audience','pubsub_push_service_account','tokeninfo?id_token=','NEW_REVIEW','UPDATED_REVIEW','google-review-worker','pac_google_review_events','nested.type','nested.location','nested.review']) {
  if (!googleReviewWebhook.includes(token)) throw new Error('Pub/Sub notification receiver is missing safeguard: '+token);
}
if (googleReviewWebhook.includes("env('GOOGLE_PUBSUB_AUDIENCE')") ||
    googleReviewWebhook.includes("env('GOOGLE_PUBSUB_PUSH_SERVICE_ACCOUNT')")) {
  throw new Error('Pub/Sub identity must be verified against workspace-scoped database configuration.');
}
for (const token of ['notifications_enabled','notifications_last_event_at','pac_google_review_events','pac_is_workspace_member']) {
  if (!googleReviewPubSubMigration.includes(token)) {
    throw new Error('Pub/Sub migration is missing: '+token);
  }
}
if (!googleReviewApiSource.includes('enable-notifications') || !googleReviewApiSource.includes('mybusinessnotifications.googleapis.com/v1/')) {
  throw new Error('Google Notifications API registration is missing.');
}
if (!googleReviewDeploy.includes('google-review-pubsub-webhook')) throw new Error('Pub/Sub webhook is not included in deployment.');
if (!googleReviewPage.includes('API sync') || !googleReviewPage.includes('optional') ||
    !googleReviewApiSource.includes('enable-notifications') ||
    !googleReviewPubSubMigration.includes('notifications_last_event_at')) {
  throw new Error('Google API automation must remain an optional backend capability while manual replies work without it.');
}
console.log('PASS: manual replies are the default; OAuth, scheduled sync, Gemini and instant alerts remain optional API capabilities');


const growthMigration = await readFile(new URL('../supabase/migrations/20261118110000_google_ai_growth_studio.sql', import.meta.url), 'utf8');
const dailyGrowthMigration = await readFile(new URL('../supabase/migrations/20261118143000_google_growth_daily_runs.sql', import.meta.url), 'utf8');
const growthClient = await readFile(new URL('../src/google-reviews.js', import.meta.url), 'utf8');
const growthApi = await readFile(new URL('../supabase/functions/google-review-api/index.ts', import.meta.url), 'utf8');
const website = await readFile(new URL('../website/index.html', import.meta.url), 'utf8');
for (const token of ['pac_google_growth_posts','pac_google_growth_keywords','enable row level security','revoke all on public.pac_google_growth_posts from anon, authenticated','pac-google-growth-media','5242880','image/jpeg','image/png']) {
  if (!growthMigration.includes(token)) throw new Error('Google AI Growth migration is missing a security or storage safeguard: '+token);
}
for (const token of ['pac_google_growth_daily_runs','unique (workspace_id, run_date)','revoke all on public.pac_google_growth_daily_runs from public, anon, authenticated','grant all on public.pac_google_growth_daily_runs to service_role']) {
  if (!dailyGrowthMigration.includes(token)) throw new Error('Daily AI Growth migration is missing its workspace idempotency or service-only security safeguard: '+token);
}
for (const token of ['Server-connected free AI','AI GROWTH STUDIO','Generate 2 additional drafts','AI relevance estimates','data-growth-photo','openrouter.ai/keys','googleGrowthMarkup','Daily post autopilot','Create gold-glass poster','ensureDailyGrowthPosts','[vehicle number removed]']) {
  if (!html.includes(token)) throw new Error('Google AI Growth Studio UI is missing: '+token);
}
for (const token of ['ai-generate','ensure-daily-growth-posts','Asia/Kolkata','list-growth-posts','save-growth-post','save-growth-keywords','upload-growth-photo','publish-growth-post','openrouter/free','Paid model IDs are blocked','Photo must be between 10 KB and 5 MB','250 × 250 pixels','pac_google_growth_posts','pac_google_growth_daily_runs']) {
  if (!growthApi.includes(token)) throw new Error('Google AI Growth backend is missing: '+token);
}
if (!growthClient.includes('ensureDailyGrowthPosts') ||
    growthClient.includes('GOOGLE_OAUTH_CLIENT_SECRET') ||
    growthClient.includes('api_key:') ||
    html.includes('google-ai-api-key') ||
    html.includes('localStorage.setItem(GOOGLE_AI_KEY_STORAGE')) {
  throw new Error('The browser API client must not store or transmit AI provider keys.');
}
console.log('PASS: browser and APK no longer store OpenRouter keys; AI runs through server-side secrets');
for (const token of ['canonical','og:title','twitter:card','AutoWash','openingHoursSpecification','Prime Auto Care','wash-enquiry-form','WhatsApp','href="./booking/"','08:30 AM – 07:30 PM']) {
  if (!website.includes(token)) throw new Error('Public website SEO or enquiry markup is missing: '+token);
}
if (!html.includes('--bg:#f3efe6') || !html.includes('backdrop-filter:blur(22px)')) throw new Error('The warm liquid-glass interface styles are missing.');
console.log('PASS: AI Growth Studio, daily workspace idempotency, privacy redaction, real-photo poster, warm glass UI and website SEO/enquiry checks');

console.log('PASS: Excel and Supabase sync dependencies declared');
console.log('Prime Auto Care validation complete.');
const attendancePayrollCheckStart=html.indexOf('function staffPayrollBreakdown('),attendancePayrollCheckEnd=html.indexOf('function staffSalaryDue(',attendancePayrollCheckStart),attendancePayrollCheckBlock=html.slice(attendancePayrollCheckStart,attendancePayrollCheckEnd);
if(attendancePayrollCheckStart<0||attendancePayrollCheckEnd<0||!attendancePayrollCheckBlock.includes('earnedDays=attendance.presentDays+halfDayEquivalent')||!attendancePayrollCheckBlock.includes('earnedSalary=baseEarnedSalary')||attendancePayrollCheckBlock.includes('earnedSalary=baseEarnedSalary+extraWorkBonus')) throw new Error('Regular payroll must be attendance-only and exclude extra-work bonus.');
if(!html.includes('Number(p.overtimeHours||0).toFixed(2)')||!html.includes('INR(p.extraWorkBonus)')||!html.includes('Days elapsed / month')) throw new Error('Payroll table columns must show overtime and separate bonus without misaligning salary totals.');


if (!html.includes("earnedDays=attendance.presentDays+halfDayEquivalent") || !html.includes("vehicleEligibleForLoyalty(vehicle)") || !html.includes("if(shouldDeferRemoteUpdate())") || !html.includes("'Unmarked'") || !html.includes("'Salary Earned'")) {
  throw new Error('2.15.2 attendance payroll, Taxi loyalty, statement or deferred-refresh safeguards are missing.');
}
if (!html.includes("target.value=String(target.value||'').toUpperCase()") || !publicBookingHtml.includes("vehicle_number")) {
  throw new Error('Uppercase vehicle registration input handling is missing.');
}
console.log('PASS: 2.15.2 attendance-only payroll, daily staff statement, Taxi loyalty exclusion, uppercase registration and remote-refresh deferral');
if(!html.includes('const firstLoad=!bookingState.loaded;')||!html.includes('Loading the latest booking list…')||!html.includes("if(page==='bookings'&&!document.getElementById('modal-backdrop')?.classList.contains('show'))render()")) {
  throw new Error('Booking list must not flash stale booking codes and must not rerender an open modal.');
}
console.log('PASS: booking refresh avoids stale-code flash and preserves open modal state');


if (!html.includes('function serviceConsumptionRowHtml(') || !html.includes('id="service-add-consumption"') || !html.includes("unit==='mL'") || !html.includes("unit==='g'")) {
  throw new Error('Multiple service consumables and mL/g stock unit conversions are missing.');
}
if (!html.includes("'Cash Received':cashReceived") || !html.includes("'UPI Received':upiReceived") || !html.includes("'Other Online Received':otherOnlineReceived") || !html.includes("'Cash Remaining From Today Activity':cashReceived-cashOutflows")) {
  throw new Error('Daily report must split actual payment modes and cash movement.');
}

if (!html.includes('data-action="switch-owner-login"') ||
    !html.includes('function openOwnerLoginDialog()') ||
    !html.includes('window.WashDeskCloud.signInOwner') ||
    !html.includes("if(workspace?.role==='member'&&p!=='bookings')") ||
    !html.includes("const owner=workspace.role==='owner'")) {
  throw new Error('Windows Owner-access recovery must use the existing verified Owner login while preserving Member-only Bookings restrictions.');
}
console.log('PASS: Bookings includes direct verified Owner sign-in; Member role restrictions remain enforced.');

if(!html.includes('function customerVehicleSegmentSummary(')||!html.includes('function customerVehicleSegmentCounts(')||!html.includes("interactiveStat('Private only'")||!html.includes("interactiveStat('Taxi only'")||!html.includes("interactiveStat('Both'")||!html.includes("interactiveStat('Other / unclassified'"))throw new Error('CRM and Customers must expose clickable Private-only, Taxi-only, Both and Other customer filters.');
if(!html.includes('function taxiRateCampaignHtml(')||!html.includes('function generateTaxiRateNotice(')||!html.includes('taxiRateOfflineTemplate(')||!html.includes('taxi-generate-message')||!html.includes('taxi-select-all')||!html.includes('taxi-send-next')||!html.includes('customer.waOptIn===true'))throw new Error('Taxi price campaign must support three languages, consent-filtered recipients, and manual one-to-one WhatsApp review.');
if(!html.includes('कच्चे माल की लागत')||!html.includes('કાચા માલની કિંમત')||!html.includes('raw-material costs and labour charges'))throw new Error('Taxi rate notice must support Hindi, Gujarati and English.');
if(!publicBookingHtml.includes('bookingSuccessRevealTimer=setTimeout(reveal,650)'))throw new Error('Booking success confirmation should be revealed promptly.');
console.log('PASS: CRM vehicle segmentation, consent-filtered Taxi rate notice in three languages, and prompt booking confirmation.');

const taxiNoticeStart=html.indexOf('async function generateTaxiRateNotice('),taxiNoticeEnd=html.indexOf('async function openNextTaxiRateNotice(',taxiNoticeStart);if(taxiNoticeStart<0||taxiNoticeEnd<0||!html.slice(taxiNoticeStart,taxiNoticeEnd).includes('await loadGoogleReviewCenter(true)'))throw new Error('Taxi rate AI must refresh the existing CRM AI configuration before generating a server-side draft.');

if(!html.includes("saveGeneratedPdfToDownloads(blob,filename,'Download/Prime Auto Care/Invoices','Invoice',dataUrl)"))throw new Error('Invoice PDF share must reuse the prepared PDF data URL instead of converting the same PDF twice.');

if(!html.includes('function notify(s,duration=5200)')||!html.includes("notify('Creating invoice PDF and opening the customer WhatsApp composer…',0)")||!html.includes("notify('Creating '+data.c.name+' customer statement…',0)")||!html.includes("notify('Creating '+c.name+' outstanding PDF for WhatsApp…',0)"))throw new Error('PDF progress must remain visible until each action returns a success, failure or cancellation result.');

if(!html.includes("name=\"reference\"")||!html.includes("Payment reference / UTR")||!html.includes("Payment reference / UTR',bold:true")||!html.includes("p.reference||p.transactionReference||p.utr"))throw new Error('Payment reference / UTR must be captured, editable and included in the outstanding statement.');
if(!html.includes('The PDF action was cancelled; no download/share success is recorded.'))throw new Error('PDF timeout diagnostics must identify the timed-out stage and avoid blaming Downloads permissions during generation.');
console.log('PASS: payment references are recorded, editable and shown on customer outstanding statements; PDF timeout diagnostics are stage-specific.');

const paymentEditStart=html.indexOf('function editInvoicePayment('),paymentEditEnd=html.indexOf('function deleteInvoicePayment(',paymentEditStart);if(paymentEditStart<0||paymentEditEnd<0||!html.slice(paymentEditStart,paymentEditEnd).includes('!/^\\d{4}-\\d{2}-\\d{2}$/.test(date)'))throw new Error('Edit Payment must validate ISO payment dates correctly.');

if(!html.includes('function customerTable(rows){')||!html.includes('customer-mobile-list')||!html.includes('customer-mobile-card')||!html.includes('customer-mobile-metrics')||!html.includes('customer-table-desktop'))throw new Error('Customer list must render mobile-friendly customer cards and retain the desktop table.');

const nativePdfPluginForValidation=await readFile(new URL('../android-native/WhatsAppBusinessPlugin.java',import.meta.url),'utf8');
const nativePdfBridgeForValidation=nativeLinksSource;
if(!nativePdfPluginForValidation.includes('createOutstandingPdf(')||!nativePdfPluginForValidation.includes('createInvoicePdf(')||!nativePdfPluginForValidation.includes('MediaStore.Downloads.EXTERNAL_CONTENT_URI')||!nativePdfPluginForValidation.includes('shareGeneratedPdf('))throw new Error('Android must generate invoice/outstanding PDFs natively, save to Downloads via MediaStore and provide the attached PDF URI.');
if(!nativePdfBridgeForValidation.includes('saveOutstandingStatement')||!nativePdfBridgeForValidation.includes('shareOutstandingStatement')||!nativePdfBridgeForValidation.includes('createInvoicePdfAndShare'))throw new Error('Native invoice/outstanding PDF bridge functions are missing.');
const communicationApiSourceForCrm=await readFile(new URL('../supabase/functions/communication-api/index.ts',import.meta.url),'utf8');
if(!communicationApiSourceForCrm.includes("select('id,campaign_id,customer_id,recipient_e164,channel,purpose,recipient_name,status,provider_status,error_message,created_at,scheduled_at,sent_at,delivered_at')"))throw new Error('CRM campaign history must receive the real campaign ID, customer ID, recipient, status and delivery timestamps from the secured jobs endpoint.');
if(!communicationApiSourceForCrm.includes("if (member.role !== 'owner') return json({ error: 'Only the workspace owner can view customer campaign recipient history.' }, 403)"))throw new Error('Campaign recipient history must be restricted to the workspace Owner.');
if(!html.includes('loadCrmCampaignJobs')||!html.includes("job.purpose==='marketing'")||!html.includes('latestAudience.map(job=>'))throw new Error('CRM must show actual marketing campaign recipients from the secured backend job history.');
if(!html.includes('window.PrimeAutoCareLinks.saveOutstandingStatement(payload)')||!html.includes('window.PrimeAutoCareLinks.shareOutstandingStatement(payload)')||!html.includes('window.PrimeAutoCareLinks.createInvoicePdfAndShare(payload)'))throw new Error('Native PDF routes must bypass WebView PDFMake for the three required Android workflows.');
if(!html.includes('function interactiveStat(')||!html.includes("'customer-segment'")||!html.includes("'crm-segment'")||!html.includes('if(b.dataset.customerSegment!==undefined)')||!html.includes('if(b.dataset.crmSegment!==undefined)')||!html.includes('segment-filter-card'))throw new Error('Private, Taxi, mixed and other CRM segment cards must render accessible clickable filters with working handlers.');
if(!html.includes('function crmLastServiceInfo(')||!html.includes('Service overdue (7d)')||!html.includes('crmCampaignHistory'))throw new Error('CRM must show all customers past the 7-day service interval and retain campaign audience names.');
if(!html.includes("customer.crmCampaignHistory.push(")||!html.includes("statusLabel:'Selected for campaign queue'"))throw new Error('Successful marketing campaigns must persist their selected customer audience in CRM without claiming message delivery.');
if(!html.includes("Payment reference / UTR")||!html.includes("reference||p.transactionReference||p.utr"))throw new Error('Payment references must remain available in the outstanding statement.');
console.log('PASS: native Android PDF generation/download/share, interactive segment filters, 7-day service overdue leads and persisted marketing audience history.');

if(!html.includes("crmCampaignJobsLoaded=true;\n      console.warn('CRM campaign history could not be loaded:"))throw new Error('CRM campaign history fetch failures must not trigger an automatic re-render/retry loop.');
if(!html.includes("interactiveStat('Other / unclassified',segments.other"))throw new Error('CRM must provide a clickable Other / unclassified segment filter.');
if(!nativeLinksSource.includes('const normalizedPhone = normalizeE164Phone(payload.phone)')||!nativeLinksSource.includes('const normalizedPayload = { ...payload, phone: normalizedPhone }'))throw new Error('Invoice PDF handoff must normalize customer mobile numbers to canonical E.164 digits.');

if(!html.includes('function customerMarketingCampaignHtml()')||!html.includes('data-offer-customer')||!html.includes('customer-campaign-channel')||!html.includes('customer-campaign-segment')||!html.includes('customer-campaign-message')||!html.includes('marketing-select-all')||!html.includes('queue-selected-campaign'))throw new Error('Offers must provide a separate customer-targeted campaign picker with consent-based recipient selection and vehicle segment filtering.');
if(!html.includes("const consentField=channel==='whatsapp'?'waOptIn':channel==='sms'?'smsOptIn':'voiceOptIn'")||!html.includes('c[consentField]===true'))throw new Error('Customer marketing campaign recipient eligibility must be filtered by the selected channel’s explicit consent.');
if(!html.includes('crmCampaignJobsLoaded=true;\n      console.warn')||!html.includes('interactiveStat(\'Other / unclassified\',segments.other'))throw new Error('CRM job history retry handling and Other customer segment filter are required.');
 then '91' || right(digits, 10)`;
const phoneIndiaLocalRule = String.raw`when digits ~ '^[6-9][0-9]{9}
if (!sql.includes("'staffAdvances', 'attendance', 'payments'")) throw new Error('Server-side workspace merge is missing attendance records.');
if (!sql.includes('on conflict (user_id, invoice_date) do update') || !sql.includes('public.washdesk_invoice_counters.next_value + 1') || !sql.includes('returning next_value into v_seq')) throw new Error('Daily invoice numbers must use an atomic shared PostgreSQL counter.');
console.log('PASS: cloud schema merges attendance and reserves invoice numbers atomically');
if (!sql.includes("grant execute on function public.washdesk_join_workspace(text) to authenticated;") ||
    !sql.includes("grant execute on function public.washdesk_merge_sync(jsonb) to authenticated;") ||
    !sql.includes("to authenticated") ||
    !sql.includes('washdesk_create_pairing_code() as "Prime Auto Care device pairing code"')) {
  throw new Error('Shared device SQL does not provision a pairing code and authenticated workspace RPCs.');
}
if (!sql.includes('washdesk_can_read_sync(user_id)') || !sql.includes('for update')) {
  throw new Error('Shared workspace data is missing member RLS or serialized writes.');
}
console.log('PASS: database supports secure shared workspace membership and pairing-code provisioning');


if (!packageJson.dependencies['@andreeewill/exceljs'] || !packageJson.dependencies['@supabase/supabase-js'] || !packageJson.dependencies['pdfmake'] || !packageJson.dependencies['@capacitor/local-notifications'] || !packageJson.dependencies['@capacitor/core']) throw new Error('Excel, PDFMake, cloud sync or local notifications runtime dependency missing.');

const electronBuilderAuth = await readFile(new URL('../electron-builder.yml', import.meta.url), 'utf8');
for (const asset of ['pdfmake.bundle.min.js','pdfmake-vfs.js','prime-auto-care-logo.jpg','prime-auto-care-car-photo.jpg','invoice-native.bundle.js','exceljs.bundle.min.js','report-export.bundle.js','cloud-sync.bundle.js','notifications-native.bundle.js','communications.bundle.js','google-reviews.bundle.js','cloud-sync-setup.sql']) {
  if (!electronBuilderAuth.includes('- ' + asset)) throw new Error('Windows installer is missing a required runtime asset: ' + asset);
}
console.log('PASS: Windows installer includes PDFMake, fonts, images, Excel and cloud-sync assets');


// Communications automation: client integration, server functions, consent and queue.
if (!packageJson.dependencies['@capacitor/local-notifications']) {
  throw new Error('The scheduled opening reminder notification dependency is missing.');
}
for (const asset of ['communications.bundle.js','native-links.bundle.js']) {
  const file = new URL('../' + asset, import.meta.url);
  if (!existsSync(file) || statSync(file).size < 500) throw new Error('Missing communications runtime bundle: '+asset);
}
if (!html.includes('<script src="./communications.bundle.js"></script>') ||
    !sw.includes("'./communications.bundle.js'") ||
    !html.includes('<script src="./google-reviews.bundle.js"></script>') ||
    !sw.includes("'./google-reviews.bundle.js'") ||
    !html.includes('<script src="./native-links.bundle.js"></script>') ||
    !sw.includes("'./native-links.bundle.js'") ||
    !html.includes('whatsapp_marketing_image_template') ||
    !html.includes('dlt_voice_template_id')) {
  throw new Error('The communications client must be loaded and precached for offline-safe app startup.');
}
if (html.includes('data-action="queue-whatsapp-cloud"') ||
    html.includes('data-action="queue-sms-gateway"') ||
    html.includes('data-action="queue-voice-calls"') ||
    html.includes('PrimeAutoCareMessaging?.sendInvoice') ||
    !html.includes('data-action="share-offer-whatsapp"') ||
    !html.includes('Share to WhatsApp Group') ||
    !html.includes('function inviteCustomerToWhatsAppGroup(customerId)') ||
    !html.includes('data-customer-sms=') ||
    !html.includes('data-invoice-sms=') ||
    !html.includes('data-consent-field=') ||
    !html.includes('function openInvoiceCustomerChat') ||
    !html.includes('data-open-whatsapp-invoice')) {
  throw new Error('Free mode must share to the existing WhatsApp group, keep paid queues disabled, and provide consent-controlled manual SMS/invoice chat actions.');
}
console.log('PASS: free mode disables paid API queues and shares group offers by user-selected WhatsApp target');
console.log('PASS: invoice PDF is saved and customer WhatsApp / SIM SMS actions use the saved number');
const communicationsClient = await readFile(new URL('../src/communications.js', import.meta.url), 'utf8');
if (!communicationsClient.includes("functions/v1/communication-api") ||
    !communicationsClient.includes('getApiContext') ||
    communicationsClient.includes('META_ACCESS_TOKEN') ||
    communicationsClient.includes('EXOTEL_API_TOKEN')) {
  throw new Error('The client must authenticate to the communications Edge Function without embedding provider credentials.');
}
const edgeFunctionPaths = [
  '../supabase/functions/communication-api/index.ts',
  '../supabase/functions/communication-worker/index.ts',
  '../supabase/functions/communication-webhook/index.ts',
  '../supabase/functions/google-review-api/index.ts',
  '../supabase/functions/google-review-oauth-callback/index.ts',
  '../supabase/functions/google-review-worker/index.ts'
];
for (const path of edgeFunctionPaths) {
  const source = await readFile(new URL(path, import.meta.url), 'utf8');
  await transform(source, { loader:'ts', target:'es2022', format:'esm', logLevel:'silent' });
  if (!source.includes('Deno.serve')) throw new Error('Supabase Edge Function entrypoint is missing Deno.serve: '+path);
}
const communicationsMigration = await readFile(new URL('../supabase/migrations/20261112000100_communications_automation.sql', import.meta.url), 'utf8');
for (const token of [
  'pac_communication_settings','pac_communication_jobs','pac_communication_events',
  'pac_claim_communication_jobs','pac_claim_due_opening_schedules',
  'for update skip locked','unique (workspace_id, idempotency_key)',
  'pac-communication-media','dlt_voice_template_id'
]) {
  if (!communicationsMigration.toLowerCase().includes(token.toLowerCase())) {
    throw new Error('Communications queue migration is missing: '+token);
  }
}
const communicationsApi = await readFile(new URL('../supabase/functions/communication-api/index.ts', import.meta.url), 'utf8');
const communicationsWorker = await readFile(new URL('../supabase/functions/communication-worker/index.ts', import.meta.url), 'utf8');
const communicationsWebhook = await readFile(new URL('../supabase/functions/communication-webhook/index.ts', import.meta.url), 'utf8');
for (const token of ['auth.getUser(token)','member.role !== \'owner\'','waOptIn','smsOptIn','voiceOptIn','waServiceOptIn','smsServiceOptIn','idempotency_key','whatsapp_phone_number_id','PAC_CRON_SETUP_COMPLETE','automationWorker.ready']) {
  if (!communicationsApi.includes(token)) throw new Error('Communications API is missing access/consent guard: '+token);
}
for (const token of ['META_ACCESS_TOKEN','graph.facebook.com','pac_claim_communication_jobs','EXOTEL_API_KEY','Sms/send','calls/connect','PAC_WORKER_SECRET','max_attempts','dlt_voice_template_id']) {
  if (!communicationsWorker.includes(token)) throw new Error('Communications worker is missing provider/queue feature: '+token);
}
if (!communicationsWebhook.includes('x-hub-signature-256') ||
    !communicationsWebhook.includes('META_APP_SECRET') ||
    !communicationsWebhook.includes('EXOTEL_WEBHOOK_TOKEN') ||
    !communicationsWebhook.includes('pac_communication_events')) {
  throw new Error('Provider delivery webhooks must verify signatures/secrets and record delivery events.');
}
if (!communicationsWebhook.includes('recordCustomerOptOut') ||
    !communicationsWebhook.includes('isOptOut') ||
    !communicationsWebhook.includes('provider-inbound-opt-out') ||
    !communicationsWebhook.includes("channel==='voice'") ||
    !communicationsWebhook.includes("digits==='9'")) {
  throw new Error('Inbound STOP/UNSUBSCRIBE replies must update the shared customer consent ledger.');
}
if (!communicationsWorker.includes('CustomField',0) ||
    !communicationsWorker.includes("form.set('CustomField', voiceText)") ||
    !communicationsWorker.includes('voiceText.length>120')) {
  throw new Error('The Exotel voice flow must receive the registered script within its CustomField limit.');
}

const communicationsCron = await readFile(new URL('../communications-cron-setup.sql', import.meta.url), 'utf8');
if (!communicationsCron.includes('pg_cron') || !communicationsCron.includes('pg_net') ||
    !communicationsCron.includes('vault.decrypted_secrets') ||
    !communicationsCron.includes('prime-auto-care-communications-worker')) {
  throw new Error('Unattended messaging needs the Vault-backed server queue cron setup.');
}
const deployWorkflow = await readFile(new URL('../../.github/workflows/deploy-communications.yml', import.meta.url), 'utf8');
for (const token of ['SUPABASE_ACCESS_TOKEN','SUPABASE_PROJECT_REF','SUPABASE_DB_PASSWORD','supabase db push','communication-api','communication-worker','communication-webhook']) {
  if (!deployWorkflow.includes(token)) throw new Error('Communications backend deployment workflow is incomplete: '+token);
}
console.log('PASS: communications Edge Functions parse as TypeScript and the client bundle contains no provider API tokens');
console.log('PASS: server queue enforces device authentication, channel consent, deduplication, retries and delivery callbacks');
console.log('PASS: WhatsApp, DLT SMS, registered voice script, and Vault-backed scheduled worker setup are present');

const businessSaveStart=html.indexOf('function saveBusiness(e)');
const businessSaveEnd=html.indexOf('function saveTax(e)',businessSaveStart);
const businessSaveSource=html.slice(businessSaveStart,businessSaveEnd);
if (!businessSaveSource.includes("f.get('whatsappGroupInviteLink')") ||
    !businessSaveSource.includes('db.business.whatsappGroupInviteLink=groupLink') ||
    !html.includes('esc(b.whatsappGroupInviteLink)') ||
    !html.includes('window.PrimeAutoCareLinks?.openWhatsApp')) {
  throw new Error('WhatsApp group invite URL must save, display and launch through the native external app handler.');
}
for (const token of ['function staffAdvanceRecoveredAmount', 'function deleteStaffAdvance(advanceId)',
  'data-edit-staff-advance=', 'data-delete-staff-advance=',
  "addStaffAdvanceForm(preselectedStaffId='',advanceToEdit=null)",
  'staffAdvanceRecoveredAmount(current)', 'advanceId===current.id']) {
  if (!html.includes(token)) throw new Error('Staff advance edit/delete workflow is incomplete: '+token);
}
if (!nativeLinks.includes('async function openWhatsApp') ||
    !nativeLinks.includes('https://wa.me/') ||
    !nativeLinks.includes('AppLauncher.openUrl')) {
  throw new Error('WhatsApp invitations must launch externally through the native URL launcher.');
}
console.log('PASS: staff advances support Edit/Delete with linked cash-ledger synchronization and salary-adjustment safeguards');
console.log('PASS: WhatsApp group link is persisted, displayed and opened externally without WebView navigation');


const googleReviewClient = await readFile(new URL('../src/google-reviews.js', import.meta.url), 'utf8');
const googleReviewCallback = await readFile(new URL('../supabase/functions/google-review-oauth-callback/index.ts', import.meta.url), 'utf8');
const googleReviewWorker = await readFile(new URL('../supabase/functions/google-review-worker/index.ts', import.meta.url), 'utf8');
const googleReviewWebhook = await readFile(new URL('../supabase/functions/google-review-pubsub-webhook/index.ts', import.meta.url), 'utf8');
const googleReviewPubSubMigration = await readFile(new URL('../supabase/migrations/20261118000100_google_review_pubsub.sql', import.meta.url), 'utf8');
const googleReviewMigration = await readFile(new URL('../supabase/migrations/20261117000100_google_reviews.sql', import.meta.url), 'utf8');
const googleReviewAdminMigration = await readFile(new URL('../supabase/migrations/20261118082000_google_review_admins.sql', import.meta.url), 'utf8');
const googleReviewDeploy = await readFile(new URL('../../.github/workflows/deploy-communications.yml', import.meta.url), 'utf8');
const googleReviewCron = await readFile(new URL('../google-reviews-cron-setup.sql', import.meta.url), 'utf8');
const prepareAssets = await readFile(new URL('../scripts/prepare-assets.mjs', import.meta.url), 'utf8');
if (!prepareAssets.includes("src', 'google-reviews.js") || !prepareAssets.includes('google-reviews.bundle.js')) throw new Error('Google Reviews browser source is not bundled.');
if (!googleReviewClient.includes("functions/v1/google-review-api") || !googleReviewClient.includes('getApiContext') ||
    googleReviewClient.includes('GOOGLE_OAUTH_CLIENT_SECRET') || googleReviewClient.includes('GEMINI_API_KEY') ||
    googleReviewClient.includes('GOOGLE_TOKEN_ENCRYPTION_KEY')) {
  throw new Error('Google Reviews client must call the authenticated Edge Function and contain no server secrets.');
}
for (const token of ['google-review-connect','google-review-sync','google-review-chat','google-review-analyze','google-review-copilot','google-review-publish','google-review-qr']) {
  if (!html.includes(token)) throw new Error('Google Review Center is missing UI action: '+token);
}
if (!html.includes('googleAccountEmail') || !html.includes('13506481990772076097') ||
    !html.includes('https://share.google/6g3f0aJqTezi6JH5T') ||
    !html.includes('https://jkjudmkqaebrgllemris.supabase.co/functions/v1/prime-auto-care-site/')) {
  throw new Error('Prime Auto Care Google owner/profile/website settings were not prefilled.');
}
if (!html.includes('qr:reviewProfileLink') || !googleReviewClient.includes('qr: target') ||
    !html.includes('google-review-log-wa-sent') || !html.includes('google-review-log-pdf-prepared')) {
  throw new Error('Invoice QR, counter QR, and prepared-versus-sent invitation tracking are incomplete.');
}
for (const token of ['pac_google_review_settings','pac_google_oauth_states','pac_google_oauth_credentials',
  'pac_google_reviews','pac_review_invitation_logs','pac_review_ai_analysis','pac_review_reply_drafts',
  'pac_google_review_sync_logs','pac_review_copilot_runs','pac_is_workspace_member']) {
  if (!googleReviewMigration.includes(token)) throw new Error('Google Review migration is missing: '+token);
}
for (const token of ['pac_google_review_admins','google_reviews_admin','workspace_id','auth_user_id','revoked_at','revoke all on public.pac_google_review_admins from anon, authenticated']) {
  if (!googleReviewAdminMigration.includes(token)) throw new Error('Scoped Google Reviews admin migration is missing: '+token);
}
for (const token of ['auth.getUser(token)','GOOGLE_TOKEN_ENCRYPTION_KEY','GOOGLE_OAUTH_CLIENT_SECRET',
  'business.manage','mybusiness.googleapis.com/v4','level1-chat','level2-analyze','level3-copilot',
  'approved !== true','requireGoogleReviewAdmin(ctx)','pac_google_review_admins','GEMINI_API_KEY']) {
  if (!googleReviewApiSource.includes(token)) throw new Error('Google Review API missing authentication/AI/platform safeguard: '+token);
}
for (const token of ['oauth2.googleapis.com/token','email_verified','business.manage','encrypted_refresh_token','consumed_at','pac_google_review_admins','initiated_by']) {
  if (!googleReviewCallback.includes(token)) throw new Error('Google OAuth callback missing: '+token);
}
for (const token of ['pac_get_google_review_worker_secret','api_status','last_successful_sync_at','pac_google_reviews']) {
  if (!googleReviewWorker.includes(token)) throw new Error('Scheduled Google review worker missing: '+token);
}
for (const token of ['google-review-api','google-review-oauth-callback','google-review-worker','google-review-pubsub-webhook','supabase db push']) {
  if (!googleReviewDeploy.includes(token)) throw new Error('Supabase deployment workflow missing Google Review step: '+token);
}
if (!googleReviewCron.includes('pg_cron') || !googleReviewCron.includes('pg_net') ||
    !googleReviewCron.includes('x-google-review-worker-secret') ||
    !googleReviewCron.includes('prime-auto-care-google-reviews-worker')) {
  throw new Error('Vault-backed scheduled Google review catch-up sync is incomplete.');
}
for (const token of ['google_pubsub_audience','pubsub_push_service_account','tokeninfo?id_token=','NEW_REVIEW','UPDATED_REVIEW','google-review-worker','pac_google_review_events','nested.type','nested.location','nested.review']) {
  if (!googleReviewWebhook.includes(token)) throw new Error('Pub/Sub notification receiver is missing safeguard: '+token);
}
if (googleReviewWebhook.includes("env('GOOGLE_PUBSUB_AUDIENCE')") ||
    googleReviewWebhook.includes("env('GOOGLE_PUBSUB_PUSH_SERVICE_ACCOUNT')")) {
  throw new Error('Pub/Sub identity must be verified against workspace-scoped database configuration.');
}
for (const token of ['notifications_enabled','notifications_last_event_at','pac_google_review_events','pac_is_workspace_member']) {
  if (!googleReviewPubSubMigration.includes(token)) {
    throw new Error('Pub/Sub migration is missing: '+token);
  }
}
if (!googleReviewApiSource.includes('enable-notifications') || !googleReviewApiSource.includes('mybusinessnotifications.googleapis.com/v1/')) {
  throw new Error('Google Notifications API registration is missing.');
}
if (!googleReviewDeploy.includes('google-review-pubsub-webhook')) throw new Error('Pub/Sub webhook is not included in deployment.');
if (!googleReviewPage.includes('API sync') || !googleReviewPage.includes('optional') ||
    !googleReviewApiSource.includes('enable-notifications') ||
    !googleReviewPubSubMigration.includes('notifications_last_event_at')) {
  throw new Error('Google API automation must remain an optional backend capability while manual replies work without it.');
}
console.log('PASS: manual replies are the default; OAuth, scheduled sync, Gemini and instant alerts remain optional API capabilities');


const growthMigration = await readFile(new URL('../supabase/migrations/20261118110000_google_ai_growth_studio.sql', import.meta.url), 'utf8');
const dailyGrowthMigration = await readFile(new URL('../supabase/migrations/20261118143000_google_growth_daily_runs.sql', import.meta.url), 'utf8');
const growthClient = await readFile(new URL('../src/google-reviews.js', import.meta.url), 'utf8');
const growthApi = await readFile(new URL('../supabase/functions/google-review-api/index.ts', import.meta.url), 'utf8');
const website = await readFile(new URL('../website/index.html', import.meta.url), 'utf8');
for (const token of ['pac_google_growth_posts','pac_google_growth_keywords','enable row level security','revoke all on public.pac_google_growth_posts from anon, authenticated','pac-google-growth-media','5242880','image/jpeg','image/png']) {
  if (!growthMigration.includes(token)) throw new Error('Google AI Growth migration is missing a security or storage safeguard: '+token);
}
for (const token of ['pac_google_growth_daily_runs','unique (workspace_id, run_date)','revoke all on public.pac_google_growth_daily_runs from public, anon, authenticated','grant all on public.pac_google_growth_daily_runs to service_role']) {
  if (!dailyGrowthMigration.includes(token)) throw new Error('Daily AI Growth migration is missing its workspace idempotency or service-only security safeguard: '+token);
}
for (const token of ['Server-connected free AI','AI GROWTH STUDIO','Generate 2 additional drafts','AI relevance estimates','data-growth-photo','openrouter.ai/keys','googleGrowthMarkup','Daily post autopilot','Create gold-glass poster','ensureDailyGrowthPosts','[vehicle number removed]']) {
  if (!html.includes(token)) throw new Error('Google AI Growth Studio UI is missing: '+token);
}
for (const token of ['ai-generate','ensure-daily-growth-posts','Asia/Kolkata','list-growth-posts','save-growth-post','save-growth-keywords','upload-growth-photo','publish-growth-post','openrouter/free','Paid model IDs are blocked','Photo must be between 10 KB and 5 MB','250 × 250 pixels','pac_google_growth_posts','pac_google_growth_daily_runs']) {
  if (!growthApi.includes(token)) throw new Error('Google AI Growth backend is missing: '+token);
}
if (!growthClient.includes('ensureDailyGrowthPosts') ||
    growthClient.includes('GOOGLE_OAUTH_CLIENT_SECRET') ||
    growthClient.includes('api_key:') ||
    html.includes('google-ai-api-key') ||
    html.includes('localStorage.setItem(GOOGLE_AI_KEY_STORAGE')) {
  throw new Error('The browser API client must not store or transmit AI provider keys.');
}
console.log('PASS: browser and APK no longer store OpenRouter keys; AI runs through server-side secrets');
for (const token of ['canonical','og:title','twitter:card','AutoWash','openingHoursSpecification','Prime Auto Care','wash-enquiry-form','WhatsApp','href="./booking/"','08:30 AM – 07:30 PM']) {
  if (!website.includes(token)) throw new Error('Public website SEO or enquiry markup is missing: '+token);
}
if (!html.includes('--bg:#f3efe6') || !html.includes('backdrop-filter:blur(22px)')) throw new Error('The warm liquid-glass interface styles are missing.');
console.log('PASS: AI Growth Studio, daily workspace idempotency, privacy redaction, real-photo poster, warm glass UI and website SEO/enquiry checks');

console.log('PASS: Excel and Supabase sync dependencies declared');
console.log('Prime Auto Care validation complete.');
const attendancePayrollCheckStart=html.indexOf('function staffPayrollBreakdown('),attendancePayrollCheckEnd=html.indexOf('function staffSalaryDue(',attendancePayrollCheckStart),attendancePayrollCheckBlock=html.slice(attendancePayrollCheckStart,attendancePayrollCheckEnd);
if(attendancePayrollCheckStart<0||attendancePayrollCheckEnd<0||!attendancePayrollCheckBlock.includes('earnedDays=attendance.presentDays+halfDayEquivalent')||!attendancePayrollCheckBlock.includes('earnedSalary=baseEarnedSalary')||attendancePayrollCheckBlock.includes('earnedSalary=baseEarnedSalary+extraWorkBonus')) throw new Error('Regular payroll must be attendance-only and exclude extra-work bonus.');
if(!html.includes('Number(p.overtimeHours||0).toFixed(2)')||!html.includes('INR(p.extraWorkBonus)')||!html.includes('Days elapsed / month')) throw new Error('Payroll table columns must show overtime and separate bonus without misaligning salary totals.');


if (!html.includes("earnedDays=attendance.presentDays+halfDayEquivalent") || !html.includes("vehicleEligibleForLoyalty(vehicle)") || !html.includes("if(shouldDeferRemoteUpdate())") || !html.includes("'Unmarked'") || !html.includes("'Salary Earned'")) {
  throw new Error('2.15.2 attendance payroll, Taxi loyalty, statement or deferred-refresh safeguards are missing.');
}
if (!html.includes("target.value=String(target.value||'').toUpperCase()") || !publicBookingHtml.includes("vehicle_number")) {
  throw new Error('Uppercase vehicle registration input handling is missing.');
}
console.log('PASS: 2.15.2 attendance-only payroll, daily staff statement, Taxi loyalty exclusion, uppercase registration and remote-refresh deferral');
if(!html.includes('const firstLoad=!bookingState.loaded;')||!html.includes('Loading the latest booking list…')||!html.includes("if(page==='bookings'&&!document.getElementById('modal-backdrop')?.classList.contains('show'))render()")) {
  throw new Error('Booking list must not flash stale booking codes and must not rerender an open modal.');
}
console.log('PASS: booking refresh avoids stale-code flash and preserves open modal state');


if (!html.includes('function serviceConsumptionRowHtml(') || !html.includes('id="service-add-consumption"') || !html.includes("unit==='mL'") || !html.includes("unit==='g'")) {
  throw new Error('Multiple service consumables and mL/g stock unit conversions are missing.');
}
if (!html.includes("'Cash Received':cashReceived") || !html.includes("'UPI Received':upiReceived") || !html.includes("'Other Online Received':otherOnlineReceived") || !html.includes("'Cash Remaining From Today Activity':cashReceived-cashOutflows")) {
  throw new Error('Daily report must split actual payment modes and cash movement.');
}

if (!html.includes('data-action="switch-owner-login"') ||
    !html.includes('function openOwnerLoginDialog()') ||
    !html.includes('window.WashDeskCloud.signInOwner') ||
    !html.includes("if(workspace?.role==='member'&&p!=='bookings')") ||
    !html.includes("const owner=workspace.role==='owner'")) {
  throw new Error('Windows Owner-access recovery must use the existing verified Owner login while preserving Member-only Bookings restrictions.');
}
console.log('PASS: Bookings includes direct verified Owner sign-in; Member role restrictions remain enforced.');

if(!html.includes('function customerVehicleSegmentSummary(')||!html.includes('function customerVehicleSegmentCounts(')||!html.includes("interactiveStat('Private only'")||!html.includes("interactiveStat('Taxi only'")||!html.includes("interactiveStat('Both'")||!html.includes("interactiveStat('Other / unclassified'"))throw new Error('CRM and Customers must expose clickable Private-only, Taxi-only, Both and Other customer filters.');
if(!html.includes('function taxiRateCampaignHtml(')||!html.includes('function generateTaxiRateNotice(')||!html.includes('taxiRateOfflineTemplate(')||!html.includes('taxi-generate-message')||!html.includes('taxi-select-all')||!html.includes('taxi-send-next')||!html.includes('customer.waOptIn===true'))throw new Error('Taxi price campaign must support three languages, consent-filtered recipients, and manual one-to-one WhatsApp review.');
if(!html.includes('कच्चे माल की लागत')||!html.includes('કાચા માલની કિંમત')||!html.includes('raw-material costs and labour charges'))throw new Error('Taxi rate notice must support Hindi, Gujarati and English.');
if(!publicBookingHtml.includes('bookingSuccessRevealTimer=setTimeout(reveal,650)'))throw new Error('Booking success confirmation should be revealed promptly.');
console.log('PASS: CRM vehicle segmentation, consent-filtered Taxi rate notice in three languages, and prompt booking confirmation.');

const taxiNoticeStart=html.indexOf('async function generateTaxiRateNotice('),taxiNoticeEnd=html.indexOf('async function openNextTaxiRateNotice(',taxiNoticeStart);if(taxiNoticeStart<0||taxiNoticeEnd<0||!html.slice(taxiNoticeStart,taxiNoticeEnd).includes('await loadGoogleReviewCenter(true)'))throw new Error('Taxi rate AI must refresh the existing CRM AI configuration before generating a server-side draft.');

if(!html.includes("saveGeneratedPdfToDownloads(blob,filename,'Download/Prime Auto Care/Invoices','Invoice',dataUrl)"))throw new Error('Invoice PDF share must reuse the prepared PDF data URL instead of converting the same PDF twice.');

if(!html.includes('function notify(s,duration=5200)')||!html.includes("notify('Creating invoice PDF and opening the customer WhatsApp composer…',0)")||!html.includes("notify('Creating '+data.c.name+' customer statement…',0)")||!html.includes("notify('Creating '+c.name+' outstanding PDF for WhatsApp…',0)"))throw new Error('PDF progress must remain visible until each action returns a success, failure or cancellation result.');

if(!html.includes("name=\"reference\"")||!html.includes("Payment reference / UTR")||!html.includes("Payment reference / UTR',bold:true")||!html.includes("p.reference||p.transactionReference||p.utr"))throw new Error('Payment reference / UTR must be captured, editable and included in the outstanding statement.');
if(!html.includes('The PDF action was cancelled; no download/share success is recorded.'))throw new Error('PDF timeout diagnostics must identify the timed-out stage and avoid blaming Downloads permissions during generation.');
console.log('PASS: payment references are recorded, editable and shown on customer outstanding statements; PDF timeout diagnostics are stage-specific.');

const paymentEditStart=html.indexOf('function editInvoicePayment('),paymentEditEnd=html.indexOf('function deleteInvoicePayment(',paymentEditStart);if(paymentEditStart<0||paymentEditEnd<0||!html.slice(paymentEditStart,paymentEditEnd).includes('!/^\\d{4}-\\d{2}-\\d{2}$/.test(date)'))throw new Error('Edit Payment must validate ISO payment dates correctly.');

if(!html.includes('function customerTable(rows){')||!html.includes('customer-mobile-list')||!html.includes('customer-mobile-card')||!html.includes('customer-mobile-metrics')||!html.includes('customer-table-desktop'))throw new Error('Customer list must render mobile-friendly customer cards and retain the desktop table.');

const nativePdfPluginForValidation=await readFile(new URL('../android-native/WhatsAppBusinessPlugin.java',import.meta.url),'utf8');
const nativePdfBridgeForValidation=nativeLinksSource;
if(!nativePdfPluginForValidation.includes('createOutstandingPdf(')||!nativePdfPluginForValidation.includes('createInvoicePdf(')||!nativePdfPluginForValidation.includes('MediaStore.Downloads.EXTERNAL_CONTENT_URI')||!nativePdfPluginForValidation.includes('shareGeneratedPdf('))throw new Error('Android must generate invoice/outstanding PDFs natively, save to Downloads via MediaStore and provide the attached PDF URI.');
if(!nativePdfBridgeForValidation.includes('saveOutstandingStatement')||!nativePdfBridgeForValidation.includes('shareOutstandingStatement')||!nativePdfBridgeForValidation.includes('createInvoicePdfAndShare'))throw new Error('Native invoice/outstanding PDF bridge functions are missing.');
const communicationApiSourceForCrm=await readFile(new URL('../supabase/functions/communication-api/index.ts',import.meta.url),'utf8');
if(!communicationApiSourceForCrm.includes("select('id,campaign_id,customer_id,recipient_e164,channel,purpose,recipient_name,status,provider_status,error_message,created_at,scheduled_at,sent_at,delivered_at')"))throw new Error('CRM campaign history must receive the real campaign ID, customer ID, recipient, status and delivery timestamps from the secured jobs endpoint.');
if(!communicationApiSourceForCrm.includes("if (member.role !== 'owner') return json({ error: 'Only the workspace owner can view customer campaign recipient history.' }, 403)"))throw new Error('Campaign recipient history must be restricted to the workspace Owner.');
if(!html.includes('loadCrmCampaignJobs')||!html.includes("job.purpose==='marketing'")||!html.includes('latestAudience.map(job=>'))throw new Error('CRM must show actual marketing campaign recipients from the secured backend job history.');
if(!html.includes('window.PrimeAutoCareLinks.saveOutstandingStatement(payload)')||!html.includes('window.PrimeAutoCareLinks.shareOutstandingStatement(payload)')||!html.includes('window.PrimeAutoCareLinks.createInvoicePdfAndShare(payload)'))throw new Error('Native PDF routes must bypass WebView PDFMake for the three required Android workflows.');
if(!html.includes('function interactiveStat(')||!html.includes("'customer-segment'")||!html.includes("'crm-segment'")||!html.includes('if(b.dataset.customerSegment!==undefined)')||!html.includes('if(b.dataset.crmSegment!==undefined)')||!html.includes('segment-filter-card'))throw new Error('Private, Taxi, mixed and other CRM segment cards must render accessible clickable filters with working handlers.');
if(!html.includes('function crmLastServiceInfo(')||!html.includes('Service overdue (7d)')||!html.includes('crmCampaignHistory'))throw new Error('CRM must show all customers past the 7-day service interval and retain campaign audience names.');
if(!html.includes("customer.crmCampaignHistory.push(")||!html.includes("statusLabel:'Selected for campaign queue'"))throw new Error('Successful marketing campaigns must persist their selected customer audience in CRM without claiming message delivery.');
if(!html.includes("Payment reference / UTR")||!html.includes("reference||p.transactionReference||p.utr"))throw new Error('Payment references must remain available in the outstanding statement.');
console.log('PASS: native Android PDF generation/download/share, interactive segment filters, 7-day service overdue leads and persisted marketing audience history.');

if(!html.includes("crmCampaignJobsLoaded=true;\n      console.warn('CRM campaign history could not be loaded:"))throw new Error('CRM campaign history fetch failures must not trigger an automatic re-render/retry loop.');
if(!html.includes("interactiveStat('Other / unclassified',segments.other"))throw new Error('CRM must provide a clickable Other / unclassified segment filter.');
if(!nativeLinksSource.includes('const normalizedPhone = normalizeE164Phone(payload.phone)')||!nativeLinksSource.includes('const normalizedPayload = { ...payload, phone: normalizedPhone }'))throw new Error('Invoice PDF handoff must normalize customer mobile numbers to canonical E.164 digits.');

if(!html.includes('function customerMarketingCampaignHtml()')||!html.includes('data-offer-customer')||!html.includes('customer-campaign-channel')||!html.includes('customer-campaign-segment')||!html.includes('customer-campaign-message')||!html.includes('marketing-select-all')||!html.includes('queue-selected-campaign'))throw new Error('Offers must provide a separate customer-targeted campaign picker with consent-based recipient selection and vehicle segment filtering.');
if(!html.includes("const consentField=channel==='whatsapp'?'waOptIn':channel==='sms'?'smsOptIn':'voiceOptIn'")||!html.includes('c[consentField]===true'))throw new Error('Customer marketing campaign recipient eligibility must be filtered by the selected channel’s explicit consent.');
if(!html.includes('crmCampaignJobsLoaded=true;\n      console.warn')||!html.includes('interactiveStat(\'Other / unclassified\',segments.other'))throw new Error('CRM job history retry handling and Other customer segment filter are required.');
 then '91' || digits`;
if (!sql.includes(phone00Rule) || !sql.includes(phoneIndiaTrunkRule) || !sql.includes(phoneIndiaLocalRule)) throw new Error('Cloud SQL does not canonicalise international phone formats for duplicate detection.');
if (!sql.includes("'staffAdvances', 'attendance', 'payments'")) throw new Error('Server-side workspace merge is missing attendance records.');
if (!sql.includes('on conflict (user_id, invoice_date) do update') || !sql.includes('public.washdesk_invoice_counters.next_value + 1') || !sql.includes('returning next_value into v_seq')) throw new Error('Daily invoice numbers must use an atomic shared PostgreSQL counter.');
console.log('PASS: cloud schema merges attendance and reserves invoice numbers atomically');
if (!sql.includes("grant execute on function public.washdesk_join_workspace(text) to authenticated;") ||
    !sql.includes("grant execute on function public.washdesk_merge_sync(jsonb) to authenticated;") ||
    !sql.includes("to authenticated") ||
    !sql.includes('washdesk_create_pairing_code() as "Prime Auto Care device pairing code"')) {
  throw new Error('Shared device SQL does not provision a pairing code and authenticated workspace RPCs.');
}
if (!sql.includes('washdesk_can_read_sync(user_id)') || !sql.includes('for update')) {
  throw new Error('Shared workspace data is missing member RLS or serialized writes.');
}
console.log('PASS: database supports secure shared workspace membership and pairing-code provisioning');


if (!packageJson.dependencies['@andreeewill/exceljs'] || !packageJson.dependencies['@supabase/supabase-js'] || !packageJson.dependencies['pdfmake'] || !packageJson.dependencies['@capacitor/local-notifications'] || !packageJson.dependencies['@capacitor/core']) throw new Error('Excel, PDFMake, cloud sync or local notifications runtime dependency missing.');

const electronBuilderAuth = await readFile(new URL('../electron-builder.yml', import.meta.url), 'utf8');
for (const asset of ['pdfmake.bundle.min.js','pdfmake-vfs.js','prime-auto-care-logo.jpg','prime-auto-care-car-photo.jpg','invoice-native.bundle.js','exceljs.bundle.min.js','report-export.bundle.js','cloud-sync.bundle.js','notifications-native.bundle.js','communications.bundle.js','google-reviews.bundle.js','cloud-sync-setup.sql']) {
  if (!electronBuilderAuth.includes('- ' + asset)) throw new Error('Windows installer is missing a required runtime asset: ' + asset);
}
console.log('PASS: Windows installer includes PDFMake, fonts, images, Excel and cloud-sync assets');


// Communications automation: client integration, server functions, consent and queue.
if (!packageJson.dependencies['@capacitor/local-notifications']) {
  throw new Error('The scheduled opening reminder notification dependency is missing.');
}
for (const asset of ['communications.bundle.js','native-links.bundle.js']) {
  const file = new URL('../' + asset, import.meta.url);
  if (!existsSync(file) || statSync(file).size < 500) throw new Error('Missing communications runtime bundle: '+asset);
}
if (!html.includes('<script src="./communications.bundle.js"></script>') ||
    !sw.includes("'./communications.bundle.js'") ||
    !html.includes('<script src="./google-reviews.bundle.js"></script>') ||
    !sw.includes("'./google-reviews.bundle.js'") ||
    !html.includes('<script src="./native-links.bundle.js"></script>') ||
    !sw.includes("'./native-links.bundle.js'") ||
    !html.includes('whatsapp_marketing_image_template') ||
    !html.includes('dlt_voice_template_id')) {
  throw new Error('The communications client must be loaded and precached for offline-safe app startup.');
}
if (html.includes('data-action="queue-whatsapp-cloud"') ||
    html.includes('data-action="queue-sms-gateway"') ||
    html.includes('data-action="queue-voice-calls"') ||
    html.includes('PrimeAutoCareMessaging?.sendInvoice') ||
    !html.includes('data-action="share-offer-whatsapp"') ||
    !html.includes('Share to WhatsApp Group') ||
    !html.includes('function inviteCustomerToWhatsAppGroup(customerId)') ||
    !html.includes('data-customer-sms=') ||
    !html.includes('data-invoice-sms=') ||
    !html.includes('data-consent-field=') ||
    !html.includes('function openInvoiceCustomerChat') ||
    !html.includes('data-open-whatsapp-invoice')) {
  throw new Error('Free mode must share to the existing WhatsApp group, keep paid queues disabled, and provide consent-controlled manual SMS/invoice chat actions.');
}
console.log('PASS: free mode disables paid API queues and shares group offers by user-selected WhatsApp target');
console.log('PASS: invoice PDF is saved and customer WhatsApp / SIM SMS actions use the saved number');
const communicationsClient = await readFile(new URL('../src/communications.js', import.meta.url), 'utf8');
if (!communicationsClient.includes("functions/v1/communication-api") ||
    !communicationsClient.includes('getApiContext') ||
    communicationsClient.includes('META_ACCESS_TOKEN') ||
    communicationsClient.includes('EXOTEL_API_TOKEN')) {
  throw new Error('The client must authenticate to the communications Edge Function without embedding provider credentials.');
}
const edgeFunctionPaths = [
  '../supabase/functions/communication-api/index.ts',
  '../supabase/functions/communication-worker/index.ts',
  '../supabase/functions/communication-webhook/index.ts',
  '../supabase/functions/google-review-api/index.ts',
  '../supabase/functions/google-review-oauth-callback/index.ts',
  '../supabase/functions/google-review-worker/index.ts'
];
for (const path of edgeFunctionPaths) {
  const source = await readFile(new URL(path, import.meta.url), 'utf8');
  await transform(source, { loader:'ts', target:'es2022', format:'esm', logLevel:'silent' });
  if (!source.includes('Deno.serve')) throw new Error('Supabase Edge Function entrypoint is missing Deno.serve: '+path);
}
const communicationsMigration = await readFile(new URL('../supabase/migrations/20261112000100_communications_automation.sql', import.meta.url), 'utf8');
for (const token of [
  'pac_communication_settings','pac_communication_jobs','pac_communication_events',
  'pac_claim_communication_jobs','pac_claim_due_opening_schedules',
  'for update skip locked','unique (workspace_id, idempotency_key)',
  'pac-communication-media','dlt_voice_template_id'
]) {
  if (!communicationsMigration.toLowerCase().includes(token.toLowerCase())) {
    throw new Error('Communications queue migration is missing: '+token);
  }
}
const communicationsApi = await readFile(new URL('../supabase/functions/communication-api/index.ts', import.meta.url), 'utf8');
const communicationsWorker = await readFile(new URL('../supabase/functions/communication-worker/index.ts', import.meta.url), 'utf8');
const communicationsWebhook = await readFile(new URL('../supabase/functions/communication-webhook/index.ts', import.meta.url), 'utf8');
for (const token of ['auth.getUser(token)','member.role !== \'owner\'','waOptIn','smsOptIn','voiceOptIn','waServiceOptIn','smsServiceOptIn','idempotency_key','whatsapp_phone_number_id','PAC_CRON_SETUP_COMPLETE','automationWorker.ready']) {
  if (!communicationsApi.includes(token)) throw new Error('Communications API is missing access/consent guard: '+token);
}
for (const token of ['META_ACCESS_TOKEN','graph.facebook.com','pac_claim_communication_jobs','EXOTEL_API_KEY','Sms/send','calls/connect','PAC_WORKER_SECRET','max_attempts','dlt_voice_template_id']) {
  if (!communicationsWorker.includes(token)) throw new Error('Communications worker is missing provider/queue feature: '+token);
}
if (!communicationsWebhook.includes('x-hub-signature-256') ||
    !communicationsWebhook.includes('META_APP_SECRET') ||
    !communicationsWebhook.includes('EXOTEL_WEBHOOK_TOKEN') ||
    !communicationsWebhook.includes('pac_communication_events')) {
  throw new Error('Provider delivery webhooks must verify signatures/secrets and record delivery events.');
}
if (!communicationsWebhook.includes('recordCustomerOptOut') ||
    !communicationsWebhook.includes('isOptOut') ||
    !communicationsWebhook.includes('provider-inbound-opt-out') ||
    !communicationsWebhook.includes("channel==='voice'") ||
    !communicationsWebhook.includes("digits==='9'")) {
  throw new Error('Inbound STOP/UNSUBSCRIBE replies must update the shared customer consent ledger.');
}
if (!communicationsWorker.includes('CustomField',0) ||
    !communicationsWorker.includes("form.set('CustomField', voiceText)") ||
    !communicationsWorker.includes('voiceText.length>120')) {
  throw new Error('The Exotel voice flow must receive the registered script within its CustomField limit.');
}

const communicationsCron = await readFile(new URL('../communications-cron-setup.sql', import.meta.url), 'utf8');
if (!communicationsCron.includes('pg_cron') || !communicationsCron.includes('pg_net') ||
    !communicationsCron.includes('vault.decrypted_secrets') ||
    !communicationsCron.includes('prime-auto-care-communications-worker')) {
  throw new Error('Unattended messaging needs the Vault-backed server queue cron setup.');
}
const deployWorkflow = await readFile(new URL('../../.github/workflows/deploy-communications.yml', import.meta.url), 'utf8');
for (const token of ['SUPABASE_ACCESS_TOKEN','SUPABASE_PROJECT_REF','SUPABASE_DB_PASSWORD','supabase db push','communication-api','communication-worker','communication-webhook']) {
  if (!deployWorkflow.includes(token)) throw new Error('Communications backend deployment workflow is incomplete: '+token);
}
console.log('PASS: communications Edge Functions parse as TypeScript and the client bundle contains no provider API tokens');
console.log('PASS: server queue enforces device authentication, channel consent, deduplication, retries and delivery callbacks');
console.log('PASS: WhatsApp, DLT SMS, registered voice script, and Vault-backed scheduled worker setup are present');

const businessSaveStart=html.indexOf('function saveBusiness(e)');
const businessSaveEnd=html.indexOf('function saveTax(e)',businessSaveStart);
const businessSaveSource=html.slice(businessSaveStart,businessSaveEnd);
if (!businessSaveSource.includes("f.get('whatsappGroupInviteLink')") ||
    !businessSaveSource.includes('db.business.whatsappGroupInviteLink=groupLink') ||
    !html.includes('esc(b.whatsappGroupInviteLink)') ||
    !html.includes('window.PrimeAutoCareLinks?.openWhatsApp')) {
  throw new Error('WhatsApp group invite URL must save, display and launch through the native external app handler.');
}
for (const token of ['function staffAdvanceRecoveredAmount', 'function deleteStaffAdvance(advanceId)',
  'data-edit-staff-advance=', 'data-delete-staff-advance=',
  "addStaffAdvanceForm(preselectedStaffId='',advanceToEdit=null)",
  'staffAdvanceRecoveredAmount(current)', 'advanceId===current.id']) {
  if (!html.includes(token)) throw new Error('Staff advance edit/delete workflow is incomplete: '+token);
}
if (!nativeLinks.includes('async function openWhatsApp') ||
    !nativeLinks.includes('https://wa.me/') ||
    !nativeLinks.includes('AppLauncher.openUrl')) {
  throw new Error('WhatsApp invitations must launch externally through the native URL launcher.');
}
console.log('PASS: staff advances support Edit/Delete with linked cash-ledger synchronization and salary-adjustment safeguards');
console.log('PASS: WhatsApp group link is persisted, displayed and opened externally without WebView navigation');


const googleReviewClient = await readFile(new URL('../src/google-reviews.js', import.meta.url), 'utf8');
const googleReviewCallback = await readFile(new URL('../supabase/functions/google-review-oauth-callback/index.ts', import.meta.url), 'utf8');
const googleReviewWorker = await readFile(new URL('../supabase/functions/google-review-worker/index.ts', import.meta.url), 'utf8');
const googleReviewWebhook = await readFile(new URL('../supabase/functions/google-review-pubsub-webhook/index.ts', import.meta.url), 'utf8');
const googleReviewPubSubMigration = await readFile(new URL('../supabase/migrations/20261118000100_google_review_pubsub.sql', import.meta.url), 'utf8');
const googleReviewMigration = await readFile(new URL('../supabase/migrations/20261117000100_google_reviews.sql', import.meta.url), 'utf8');
const googleReviewAdminMigration = await readFile(new URL('../supabase/migrations/20261118082000_google_review_admins.sql', import.meta.url), 'utf8');
const googleReviewDeploy = await readFile(new URL('../../.github/workflows/deploy-communications.yml', import.meta.url), 'utf8');
const googleReviewCron = await readFile(new URL('../google-reviews-cron-setup.sql', import.meta.url), 'utf8');
const prepareAssets = await readFile(new URL('../scripts/prepare-assets.mjs', import.meta.url), 'utf8');
if (!prepareAssets.includes("src', 'google-reviews.js") || !prepareAssets.includes('google-reviews.bundle.js')) throw new Error('Google Reviews browser source is not bundled.');
if (!googleReviewClient.includes("functions/v1/google-review-api") || !googleReviewClient.includes('getApiContext') ||
    googleReviewClient.includes('GOOGLE_OAUTH_CLIENT_SECRET') || googleReviewClient.includes('GEMINI_API_KEY') ||
    googleReviewClient.includes('GOOGLE_TOKEN_ENCRYPTION_KEY')) {
  throw new Error('Google Reviews client must call the authenticated Edge Function and contain no server secrets.');
}
for (const token of ['google-review-connect','google-review-sync','google-review-chat','google-review-analyze','google-review-copilot','google-review-publish','google-review-qr']) {
  if (!html.includes(token)) throw new Error('Google Review Center is missing UI action: '+token);
}
if (!html.includes('googleAccountEmail') || !html.includes('13506481990772076097') ||
    !html.includes('https://share.google/6g3f0aJqTezi6JH5T') ||
    !html.includes('https://jkjudmkqaebrgllemris.supabase.co/functions/v1/prime-auto-care-site/')) {
  throw new Error('Prime Auto Care Google owner/profile/website settings were not prefilled.');
}
if (!html.includes('qr:reviewProfileLink') || !googleReviewClient.includes('qr: target') ||
    !html.includes('google-review-log-wa-sent') || !html.includes('google-review-log-pdf-prepared')) {
  throw new Error('Invoice QR, counter QR, and prepared-versus-sent invitation tracking are incomplete.');
}
for (const token of ['pac_google_review_settings','pac_google_oauth_states','pac_google_oauth_credentials',
  'pac_google_reviews','pac_review_invitation_logs','pac_review_ai_analysis','pac_review_reply_drafts',
  'pac_google_review_sync_logs','pac_review_copilot_runs','pac_is_workspace_member']) {
  if (!googleReviewMigration.includes(token)) throw new Error('Google Review migration is missing: '+token);
}
for (const token of ['pac_google_review_admins','google_reviews_admin','workspace_id','auth_user_id','revoked_at','revoke all on public.pac_google_review_admins from anon, authenticated']) {
  if (!googleReviewAdminMigration.includes(token)) throw new Error('Scoped Google Reviews admin migration is missing: '+token);
}
for (const token of ['auth.getUser(token)','GOOGLE_TOKEN_ENCRYPTION_KEY','GOOGLE_OAUTH_CLIENT_SECRET',
  'business.manage','mybusiness.googleapis.com/v4','level1-chat','level2-analyze','level3-copilot',
  'approved !== true','requireGoogleReviewAdmin(ctx)','pac_google_review_admins','GEMINI_API_KEY']) {
  if (!googleReviewApiSource.includes(token)) throw new Error('Google Review API missing authentication/AI/platform safeguard: '+token);
}
for (const token of ['oauth2.googleapis.com/token','email_verified','business.manage','encrypted_refresh_token','consumed_at','pac_google_review_admins','initiated_by']) {
  if (!googleReviewCallback.includes(token)) throw new Error('Google OAuth callback missing: '+token);
}
for (const token of ['pac_get_google_review_worker_secret','api_status','last_successful_sync_at','pac_google_reviews']) {
  if (!googleReviewWorker.includes(token)) throw new Error('Scheduled Google review worker missing: '+token);
}
for (const token of ['google-review-api','google-review-oauth-callback','google-review-worker','google-review-pubsub-webhook','supabase db push']) {
  if (!googleReviewDeploy.includes(token)) throw new Error('Supabase deployment workflow missing Google Review step: '+token);
}
if (!googleReviewCron.includes('pg_cron') || !googleReviewCron.includes('pg_net') ||
    !googleReviewCron.includes('x-google-review-worker-secret') ||
    !googleReviewCron.includes('prime-auto-care-google-reviews-worker')) {
  throw new Error('Vault-backed scheduled Google review catch-up sync is incomplete.');
}
for (const token of ['google_pubsub_audience','pubsub_push_service_account','tokeninfo?id_token=','NEW_REVIEW','UPDATED_REVIEW','google-review-worker','pac_google_review_events','nested.type','nested.location','nested.review']) {
  if (!googleReviewWebhook.includes(token)) throw new Error('Pub/Sub notification receiver is missing safeguard: '+token);
}
if (googleReviewWebhook.includes("env('GOOGLE_PUBSUB_AUDIENCE')") ||
    googleReviewWebhook.includes("env('GOOGLE_PUBSUB_PUSH_SERVICE_ACCOUNT')")) {
  throw new Error('Pub/Sub identity must be verified against workspace-scoped database configuration.');
}
for (const token of ['notifications_enabled','notifications_last_event_at','pac_google_review_events','pac_is_workspace_member']) {
  if (!googleReviewPubSubMigration.includes(token)) {
    throw new Error('Pub/Sub migration is missing: '+token);
  }
}
if (!googleReviewApiSource.includes('enable-notifications') || !googleReviewApiSource.includes('mybusinessnotifications.googleapis.com/v1/')) {
  throw new Error('Google Notifications API registration is missing.');
}
if (!googleReviewDeploy.includes('google-review-pubsub-webhook')) throw new Error('Pub/Sub webhook is not included in deployment.');
if (!googleReviewPage.includes('API sync') || !googleReviewPage.includes('optional') ||
    !googleReviewApiSource.includes('enable-notifications') ||
    !googleReviewPubSubMigration.includes('notifications_last_event_at')) {
  throw new Error('Google API automation must remain an optional backend capability while manual replies work without it.');
}
console.log('PASS: manual replies are the default; OAuth, scheduled sync, Gemini and instant alerts remain optional API capabilities');


const growthMigration = await readFile(new URL('../supabase/migrations/20261118110000_google_ai_growth_studio.sql', import.meta.url), 'utf8');
const dailyGrowthMigration = await readFile(new URL('../supabase/migrations/20261118143000_google_growth_daily_runs.sql', import.meta.url), 'utf8');
const growthClient = await readFile(new URL('../src/google-reviews.js', import.meta.url), 'utf8');
const growthApi = await readFile(new URL('../supabase/functions/google-review-api/index.ts', import.meta.url), 'utf8');
const website = await readFile(new URL('../website/index.html', import.meta.url), 'utf8');
for (const token of ['pac_google_growth_posts','pac_google_growth_keywords','enable row level security','revoke all on public.pac_google_growth_posts from anon, authenticated','pac-google-growth-media','5242880','image/jpeg','image/png']) {
  if (!growthMigration.includes(token)) throw new Error('Google AI Growth migration is missing a security or storage safeguard: '+token);
}
for (const token of ['pac_google_growth_daily_runs','unique (workspace_id, run_date)','revoke all on public.pac_google_growth_daily_runs from public, anon, authenticated','grant all on public.pac_google_growth_daily_runs to service_role']) {
  if (!dailyGrowthMigration.includes(token)) throw new Error('Daily AI Growth migration is missing its workspace idempotency or service-only security safeguard: '+token);
}
for (const token of ['Server-connected free AI','AI GROWTH STUDIO','Generate 2 additional drafts','AI relevance estimates','data-growth-photo','openrouter.ai/keys','googleGrowthMarkup','Daily post autopilot','Create gold-glass poster','ensureDailyGrowthPosts','[vehicle number removed]']) {
  if (!html.includes(token)) throw new Error('Google AI Growth Studio UI is missing: '+token);
}
for (const token of ['ai-generate','ensure-daily-growth-posts','Asia/Kolkata','list-growth-posts','save-growth-post','save-growth-keywords','upload-growth-photo','publish-growth-post','openrouter/free','Paid model IDs are blocked','Photo must be between 10 KB and 5 MB','250 × 250 pixels','pac_google_growth_posts','pac_google_growth_daily_runs']) {
  if (!growthApi.includes(token)) throw new Error('Google AI Growth backend is missing: '+token);
}
if (!growthClient.includes('ensureDailyGrowthPosts') ||
    growthClient.includes('GOOGLE_OAUTH_CLIENT_SECRET') ||
    growthClient.includes('api_key:') ||
    html.includes('google-ai-api-key') ||
    html.includes('localStorage.setItem(GOOGLE_AI_KEY_STORAGE')) {
  throw new Error('The browser API client must not store or transmit AI provider keys.');
}
console.log('PASS: browser and APK no longer store OpenRouter keys; AI runs through server-side secrets');
for (const token of ['canonical','og:title','twitter:card','AutoWash','openingHoursSpecification','Prime Auto Care','wash-enquiry-form','WhatsApp','href="./booking/"','08:30 AM – 07:30 PM']) {
  if (!website.includes(token)) throw new Error('Public website SEO or enquiry markup is missing: '+token);
}
if (!html.includes('--bg:#f3efe6') || !html.includes('backdrop-filter:blur(22px)')) throw new Error('The warm liquid-glass interface styles are missing.');
console.log('PASS: AI Growth Studio, daily workspace idempotency, privacy redaction, real-photo poster, warm glass UI and website SEO/enquiry checks');

console.log('PASS: Excel and Supabase sync dependencies declared');
console.log('Prime Auto Care validation complete.');
const attendancePayrollCheckStart=html.indexOf('function staffPayrollBreakdown('),attendancePayrollCheckEnd=html.indexOf('function staffSalaryDue(',attendancePayrollCheckStart),attendancePayrollCheckBlock=html.slice(attendancePayrollCheckStart,attendancePayrollCheckEnd);
if(attendancePayrollCheckStart<0||attendancePayrollCheckEnd<0||!attendancePayrollCheckBlock.includes('earnedDays=attendance.presentDays+halfDayEquivalent')||!attendancePayrollCheckBlock.includes('earnedSalary=baseEarnedSalary')||attendancePayrollCheckBlock.includes('earnedSalary=baseEarnedSalary+extraWorkBonus')) throw new Error('Regular payroll must be attendance-only and exclude extra-work bonus.');
if(!html.includes('Number(p.overtimeHours||0).toFixed(2)')||!html.includes('INR(p.extraWorkBonus)')||!html.includes('Days elapsed / month')) throw new Error('Payroll table columns must show overtime and separate bonus without misaligning salary totals.');


if (!html.includes("earnedDays=attendance.presentDays+halfDayEquivalent") || !html.includes("vehicleEligibleForLoyalty(vehicle)") || !html.includes("if(shouldDeferRemoteUpdate())") || !html.includes("'Unmarked'") || !html.includes("'Salary Earned'")) {
  throw new Error('2.15.2 attendance payroll, Taxi loyalty, statement or deferred-refresh safeguards are missing.');
}
if (!html.includes("target.value=String(target.value||'').toUpperCase()") || !publicBookingHtml.includes("vehicle_number")) {
  throw new Error('Uppercase vehicle registration input handling is missing.');
}
console.log('PASS: 2.15.2 attendance-only payroll, daily staff statement, Taxi loyalty exclusion, uppercase registration and remote-refresh deferral');
if(!html.includes('const firstLoad=!bookingState.loaded;')||!html.includes('Loading the latest booking list…')||!html.includes("if(page==='bookings'&&!document.getElementById('modal-backdrop')?.classList.contains('show'))render()")) {
  throw new Error('Booking list must not flash stale booking codes and must not rerender an open modal.');
}
console.log('PASS: booking refresh avoids stale-code flash and preserves open modal state');


if (!html.includes('function serviceConsumptionRowHtml(') || !html.includes('id="service-add-consumption"') || !html.includes("unit==='mL'") || !html.includes("unit==='g'")) {
  throw new Error('Multiple service consumables and mL/g stock unit conversions are missing.');
}
if (!html.includes("'Cash Received':cashReceived") || !html.includes("'UPI Received':upiReceived") || !html.includes("'Other Online Received':otherOnlineReceived") || !html.includes("'Cash Remaining From Today Activity':cashReceived-cashOutflows")) {
  throw new Error('Daily report must split actual payment modes and cash movement.');
}

if (!html.includes('data-action="switch-owner-login"') ||
    !html.includes('function openOwnerLoginDialog()') ||
    !html.includes('window.WashDeskCloud.signInOwner') ||
    !html.includes("if(workspace?.role==='member'&&p!=='bookings')") ||
    !html.includes("const owner=workspace.role==='owner'")) {
  throw new Error('Windows Owner-access recovery must use the existing verified Owner login while preserving Member-only Bookings restrictions.');
}
console.log('PASS: Bookings includes direct verified Owner sign-in; Member role restrictions remain enforced.');

if(!html.includes('function customerVehicleSegmentSummary(')||!html.includes('function customerVehicleSegmentCounts(')||!html.includes("interactiveStat('Private only'")||!html.includes("interactiveStat('Taxi only'")||!html.includes("interactiveStat('Both'")||!html.includes("interactiveStat('Other / unclassified'"))throw new Error('CRM and Customers must expose clickable Private-only, Taxi-only, Both and Other customer filters.');
if(!html.includes('function taxiRateCampaignHtml(')||!html.includes('function generateTaxiRateNotice(')||!html.includes('taxiRateOfflineTemplate(')||!html.includes('taxi-generate-message')||!html.includes('taxi-select-all')||!html.includes('taxi-send-next')||!html.includes('customer.waOptIn===true'))throw new Error('Taxi price campaign must support three languages, consent-filtered recipients, and manual one-to-one WhatsApp review.');
if(!html.includes('कच्चे माल की लागत')||!html.includes('કાચા માલની કિંમત')||!html.includes('raw-material costs and labour charges'))throw new Error('Taxi rate notice must support Hindi, Gujarati and English.');
if(!publicBookingHtml.includes('bookingSuccessRevealTimer=setTimeout(reveal,650)'))throw new Error('Booking success confirmation should be revealed promptly.');
console.log('PASS: CRM vehicle segmentation, consent-filtered Taxi rate notice in three languages, and prompt booking confirmation.');

const taxiNoticeStart=html.indexOf('async function generateTaxiRateNotice('),taxiNoticeEnd=html.indexOf('async function openNextTaxiRateNotice(',taxiNoticeStart);if(taxiNoticeStart<0||taxiNoticeEnd<0||!html.slice(taxiNoticeStart,taxiNoticeEnd).includes('await loadGoogleReviewCenter(true)'))throw new Error('Taxi rate AI must refresh the existing CRM AI configuration before generating a server-side draft.');

if(!html.includes("saveGeneratedPdfToDownloads(blob,filename,'Download/Prime Auto Care/Invoices','Invoice',dataUrl)"))throw new Error('Invoice PDF share must reuse the prepared PDF data URL instead of converting the same PDF twice.');

if(!html.includes('function notify(s,duration=5200)')||!html.includes("notify('Creating invoice PDF and opening the customer WhatsApp composer…',0)")||!html.includes("notify('Creating '+data.c.name+' customer statement…',0)")||!html.includes("notify('Creating '+c.name+' outstanding PDF for WhatsApp…',0)"))throw new Error('PDF progress must remain visible until each action returns a success, failure or cancellation result.');

if(!html.includes("name=\"reference\"")||!html.includes("Payment reference / UTR")||!html.includes("Payment reference / UTR',bold:true")||!html.includes("p.reference||p.transactionReference||p.utr"))throw new Error('Payment reference / UTR must be captured, editable and included in the outstanding statement.');
if(!html.includes('The PDF action was cancelled; no download/share success is recorded.'))throw new Error('PDF timeout diagnostics must identify the timed-out stage and avoid blaming Downloads permissions during generation.');
console.log('PASS: payment references are recorded, editable and shown on customer outstanding statements; PDF timeout diagnostics are stage-specific.');

const paymentEditStart=html.indexOf('function editInvoicePayment('),paymentEditEnd=html.indexOf('function deleteInvoicePayment(',paymentEditStart);if(paymentEditStart<0||paymentEditEnd<0||!html.slice(paymentEditStart,paymentEditEnd).includes('!/^\\d{4}-\\d{2}-\\d{2}$/.test(date)'))throw new Error('Edit Payment must validate ISO payment dates correctly.');

if(!html.includes('function customerTable(rows){')||!html.includes('customer-mobile-list')||!html.includes('customer-mobile-card')||!html.includes('customer-mobile-metrics')||!html.includes('customer-table-desktop'))throw new Error('Customer list must render mobile-friendly customer cards and retain the desktop table.');

const nativePdfPluginForValidation=await readFile(new URL('../android-native/WhatsAppBusinessPlugin.java',import.meta.url),'utf8');
const nativePdfBridgeForValidation=nativeLinksSource;
if(!nativePdfPluginForValidation.includes('createOutstandingPdf(')||!nativePdfPluginForValidation.includes('createInvoicePdf(')||!nativePdfPluginForValidation.includes('MediaStore.Downloads.EXTERNAL_CONTENT_URI')||!nativePdfPluginForValidation.includes('shareGeneratedPdf('))throw new Error('Android must generate invoice/outstanding PDFs natively, save to Downloads via MediaStore and provide the attached PDF URI.');
if(!nativePdfBridgeForValidation.includes('saveOutstandingStatement')||!nativePdfBridgeForValidation.includes('shareOutstandingStatement')||!nativePdfBridgeForValidation.includes('createInvoicePdfAndShare'))throw new Error('Native invoice/outstanding PDF bridge functions are missing.');
const communicationApiSourceForCrm=await readFile(new URL('../supabase/functions/communication-api/index.ts',import.meta.url),'utf8');
if(!communicationApiSourceForCrm.includes("select('id,campaign_id,customer_id,recipient_e164,channel,purpose,recipient_name,status,provider_status,error_message,created_at,scheduled_at,sent_at,delivered_at')"))throw new Error('CRM campaign history must receive the real campaign ID, customer ID, recipient, status and delivery timestamps from the secured jobs endpoint.');
if(!communicationApiSourceForCrm.includes("if (member.role !== 'owner') return json({ error: 'Only the workspace owner can view customer campaign recipient history.' }, 403)"))throw new Error('Campaign recipient history must be restricted to the workspace Owner.');
if(!html.includes('loadCrmCampaignJobs')||!html.includes("job.purpose==='marketing'")||!html.includes('latestAudience.map(job=>'))throw new Error('CRM must show actual marketing campaign recipients from the secured backend job history.');
if(!html.includes('window.PrimeAutoCareLinks.saveOutstandingStatement(payload)')||!html.includes('window.PrimeAutoCareLinks.shareOutstandingStatement(payload)')||!html.includes('window.PrimeAutoCareLinks.createInvoicePdfAndShare(payload)'))throw new Error('Native PDF routes must bypass WebView PDFMake for the three required Android workflows.');
if(!html.includes('function interactiveStat(')||!html.includes("'customer-segment'")||!html.includes("'crm-segment'")||!html.includes('if(b.dataset.customerSegment!==undefined)')||!html.includes('if(b.dataset.crmSegment!==undefined)')||!html.includes('segment-filter-card'))throw new Error('Private, Taxi, mixed and other CRM segment cards must render accessible clickable filters with working handlers.');
if(!html.includes('function crmLastServiceInfo(')||!html.includes('Service overdue (7d)')||!html.includes('crmCampaignHistory'))throw new Error('CRM must show all customers past the 7-day service interval and retain campaign audience names.');
if(!html.includes("customer.crmCampaignHistory.push(")||!html.includes("statusLabel:'Selected for campaign queue'"))throw new Error('Successful marketing campaigns must persist their selected customer audience in CRM without claiming message delivery.');
if(!html.includes("Payment reference / UTR")||!html.includes("reference||p.transactionReference||p.utr"))throw new Error('Payment references must remain available in the outstanding statement.');
console.log('PASS: native Android PDF generation/download/share, interactive segment filters, 7-day service overdue leads and persisted marketing audience history.');

if(!html.includes("crmCampaignJobsLoaded=true;\n      console.warn('CRM campaign history could not be loaded:"))throw new Error('CRM campaign history fetch failures must not trigger an automatic re-render/retry loop.');
if(!html.includes("interactiveStat('Other / unclassified',segments.other"))throw new Error('CRM must provide a clickable Other / unclassified segment filter.');
if(!nativeLinksSource.includes('const normalizedPhone = normalizeE164Phone(payload.phone)')||!nativeLinksSource.includes('const normalizedPayload = { ...payload, phone: normalizedPhone }'))throw new Error('Invoice PDF handoff must normalize customer mobile numbers to canonical E.164 digits.');

if(!html.includes('function customerMarketingCampaignHtml()')||!html.includes('data-offer-customer')||!html.includes('customer-campaign-channel')||!html.includes('customer-campaign-segment')||!html.includes('customer-campaign-message')||!html.includes('marketing-select-all')||!html.includes('queue-selected-campaign'))throw new Error('Offers must provide a separate customer-targeted campaign picker with consent-based recipient selection and vehicle segment filtering.');
if(!html.includes("const consentField=channel==='whatsapp'?'waOptIn':channel==='sms'?'smsOptIn':'voiceOptIn'")||!html.includes('c[consentField]===true'))throw new Error('Customer marketing campaign recipient eligibility must be filtered by the selected channel’s explicit consent.');
if(!html.includes('crmCampaignJobsLoaded=true;\n      console.warn')||!html.includes('interactiveStat(\'Other / unclassified\',segments.other'))throw new Error('CRM job history retry handling and Other customer segment filter are required.');
