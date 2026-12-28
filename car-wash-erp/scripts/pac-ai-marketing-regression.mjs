import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');

const [app,crm,cloud,prepare,builder,workflow,sql,aiMigration,security,agent,leadCapture,connector,compose,serviceMigration,serviceRollback] = await Promise.all([
  read('index.html'),
  read('src/marketing-crm.js'),
  read('src/cloud-sync.js'),
  read('scripts/prepare-assets.mjs'),
  read('electron-builder.yml'),
  read('../.github/workflows/build-installers.yml'),
  read('../supabase/ai_marketing_setup.sql'),
  read('supabase/migrations/20261228000100_pac_ai_marketing_crm.sql'),
  read('docs/AI-MARKETING-CRM-SECURITY-REVIEW.md'),
  read('supabase/functions/agent-webhook/index.ts'),
  read('supabase/functions/lead-capture/index.ts'),
  read('../ai-marketing-automation/vercel_website_connector.js'),
  read('../ai-marketing-automation/docker-compose.yml'),
  read('supabase/migrations/20261227000100_pac_owner_service_display_names.sql'),
  read('supabase/migrations/20261227000100_pac_owner_service_display_names.rollback.sql')
]);

assert.match(app,/data-page="ai-marketing-crm"/,'shared app navigation includes AI Marketing & CRM');
assert.ok(app.includes("'ai-marketing-crm':'AI Marketing & CRM'"),'shared app heading recognises AI Marketing & CRM');
assert.match(app,/window\.PrimeAutoCareMarketingCRM\?\.enter/,'CRM page starts its authenticated data load on entry');
assert.match(app,/window\.PrimeAutoCareMarketingCRM\?\.leave/,'CRM page releases Realtime subscriptions on exit');
assert.match(app,/marketing-crm\.bundle\.js/,'shared app loads the AI Marketing CRM bundle');

assert.doesNotMatch(app,/data-page="google-reviews"/,'Google Review Center menu item is removed');
assert.doesNotMatch(app,/'google-reviews':/,'Google Review Center route and page title are removed');
assert.doesNotMatch(app,/function googleReviews\(/,'Google Review Center screen renderer is removed');
assert.doesNotMatch(app,/function googleReviewSetupMarkup\(/,'Google Review setup screen is removed');
assert.doesNotMatch(app,/function googleGrowthMarkup\(/,'Google Business Growth Studio screen is removed from the app');
assert.doesNotMatch(app,/data-action="google-review-/,'Google Review Center app-only action buttons are removed');
assert.doesNotMatch(app,/loadGoogleReviewCenter\(/,'Google Review Center page loader is removed');
assert.match(app,/async function loadAiDraftConfig\(force=false\)/,'authenticated AI draft configuration helper is retained for CRM drafts');
assert.match(app,/async function runAiDraft\(task,context\)/,'minimal authenticated server-side Gemini generation helper is retained for CRM drafts');
assert.match(app,/async function loadAiDraftConfig\(force=false\)/,'CRM AI draft readiness is loaded without the removed Review Center screen');
assert.match(app,/PrimeAutoCareAIDrafts/,'the standalone authenticated AI draft client is loaded');
assert.doesNotMatch(app,/messageGroupManagerHtml/,'Offer & WhatsApp no longer renders Group Manager');
assert.doesNotMatch(app,/data-edit-message-recipient|data-delete-message-recipient|data-action="add-message-recipient"/,'Group Manager recipient edit/delete controls are removed');
assert.match(app,/data-action="copy-group-invite-link"/,'ordinary WhatsApp group invitation link remains available');
assert.match(app,/function customerMarketingCampaignHtml\(/,'customer marketing campaigns remain available');
assert.match(app,/workspace\?\.role==='member'&&p!=='bookings'/,'existing Member / staff bookings-only permission remains intact');

assert.match(crm,/Reached Today/,'AI CRM shows Reached Today KPI');
assert.match(crm,/Explained by AI Today/,'AI CRM shows Explained by AI Today KPI');
assert.match(crm,/Interested Leads/,'AI CRM shows Interested Leads KPI');
assert.match(crm,/leadQuery\.set\('status','eq\.Interested'\)/,'AI CRM loads Interested leads through the PostgREST status filter');
assert.match(crm,/state\.filter==='All'/,'AI CRM supports All Leads filter');
assert.match(crm,/state\.filter==='Booked'/,'AI CRM supports Booked filter');
assert.match(crm,/data-pac-ai-status="Booked"/,'AI CRM exposes Mark Booked action');
assert.match(crm,/data-pac-ai-status="Review_Requested"/,'AI CRM preserves Request Review status');
assert.match(crm,/washdesk_owner_update_crm_lead_status/,'Owner lead status changes use the atomic status-and-activity RPC');
assert.match(crm,/window\.confirm\(.*activity history/,'lead status changes require Owner confirmation and explain the audit effect');
assert.match(crm,/p_workspace_id:ctx\.workspace\.workspace_id/,'lead status RPC is scoped to the active workspace');
assert.doesNotMatch(crm,/rest\(TABLE_LEADS, query\.toString\(\), \{\s*ctx, method:'PATCH'/,'CRM does not update status without the atomic audit RPC');
assert.match(crm,/https:\/\/wa\.me\//,'AI CRM creates WhatsApp chat links');
assert.match(crm,/tel:\+/,'AI CRM creates validated telephone links');
assert.match(crm,/mailto:/,'AI CRM creates mailto links');
assert.match(crm,/subscribeWorkspaceChanges/,'AI CRM subscribes to realtime lead/log updates');
assert.match(cloud,/function subscribeWorkspaceChanges/,'shared cloud module exposes workspace-scoped subscriptions');
assert.match(cloud,/workspace\.role !== 'owner'/,'Realtime marketing subscription requires Owner role');
assert.match(crm,/ctx\.workspace\.role !== 'owner'/,'AI CRM data requests require Owner role');
assert.match(crm,/Asia\/Kolkata/,'AI CRM KPI day boundaries use Asia/Kolkata');
assert.match(crm,/whatsapp_opt_in !== true/,'AI CRM does not treat missing WhatsApp opt-in as consent');
assert.match(crm,/data-pac-ai-opt-out/,'Owner CRM exposes a manual opt-out action for opted-in leads');
assert.match(crm,/washdesk_owner_opt_out_whatsapp/,'Owner CRM persists WhatsApp opt-out through the secure database RPC');
assert.match(crm,/p_workspace_id:ctx\.workspace\.workspace_id/,'Owner opt-out RPC is scoped to the active workspace');
assert.doesNotMatch(crm,/SUPABASE_SERVICE_ROLE_KEY|service_role/i,'APK/EXE CRM has no service-role secret');

assert.match(prepare,/marketing-crm\.bundle\.js/,'release asset preparation bundles the CRM module');
assert.match(builder,/marketing-crm\.bundle\.js/,'Windows Electron installer includes the CRM bundle');
assert.match(workflow,/marketing-crm\.bundle\.js/,'Android www asset copy includes the CRM bundle');
assert.match(workflow,/deno check car-wash-erp\/supabase\/functions\/agent-webhook\/index\.ts/,'CI type-checks the secure automation Edge Function');
assert.match(workflow,/deno check car-wash-erp\/supabase\/functions\/lead-capture\/index\.ts/,'CI type-checks the public lead-capture Edge Function');

assert.match(aiMigration,/PAC_RELEASE_GATE_BLOCKED/,'versioned AI CRM migration is fail-closed');
assert.ok(aiMigration.indexOf('do $release_gate$') >= 0 && aiMigration.indexOf('do $release_gate$') < aiMigration.indexOf('create table if not exists public.marketing_leads'), 'AI CRM release gate runs before the first table DDL');
assert.match(aiMigration, /app\.pac_verified_backup_sha256/, 'AI CRM migration requires verified backup evidence');
assert.match(aiMigration, /app\.pac_staging_validation_sha256/, 'AI CRM migration requires isolated staging evidence');
assert.match(aiMigration, /app\.pac_backup_restore_verified/, 'AI CRM migration requires successful restore rehearsal');
assert.match(aiMigration, /app\.pac_owner_approved_secure_lead_model/, 'AI CRM migration requires Owner approval of the least-privilege access model');
assert.match(aiMigration,/create or replace function public\.washdesk_owner_opt_out_whatsapp/,'AI CRM migration provides an authenticated Owner opt-out RPC');
assert.match(aiMigration,/create or replace function public\.washdesk_owner_update_crm_lead_status/,'AI CRM migration provides atomic lead status and audit RPC');
assert.match(aiMigration,/LEAD_BOOKED/,'AI CRM activity schema records booked lead changes');
assert.match(aiMigration,/REVIEW_REQUESTED/,'AI CRM activity schema records review requests separately from sent reviews');
assert.match(aiMigration,/grant execute on function public\.washdesk_owner_update_crm_lead_status\(uuid,uuid,text\) to authenticated/,'authenticated CRM clients can call the Owner status RPC subject to its Owner check');

assert.match(aiMigration,/m\.auth_user_id = v_owner[\s\S]*?m\.role = 'owner'/,'Owner opt-out RPC rechecks the active workspace Owner membership');
assert.match(aiMigration,/grant execute on function public\.washdesk_owner_opt_out_whatsapp\(uuid,text\) to authenticated/,'Owner opt-out RPC is executable by authenticated app users only');
assert.match(aiMigration,/revoke all on function public\.washdesk_owner_opt_out_whatsapp\(uuid,text\) from public, anon/,'anonymous users cannot call the Owner opt-out RPC');
assert.match(sql,/agent_activity_logs/,'AI Marketing SQL creates the requested agent activity table');
assert.match(sql,/WHATSAPP_OPT_OUT/,'AI Marketing audit schema records explicit WhatsApp opt-outs');
assert.match(sql,/whatsapp_opt_in boolean not null default false/,'AI lead table defaults WhatsApp marketing consent to false');
assert.match(sql,/workspace_id uuid not null/,'AI Marketing tables are isolated by workspace');
assert.match(sql,/enable row level security/i,'AI Marketing tables enable RLS');
assert.match(sql,/alter publication supabase_realtime add table public\.marketing_leads/,'marketing leads are configured for Realtime');
assert.match(sql,/alter publication supabase_realtime add table public\.agent_activity_logs/,'agent activity is configured for Realtime');
assert.match(sql,/revoke all on table public\.marketing_leads from anon/,'anonymous table access is explicitly revoked');
assert.match(sql,/revoke all on table public\.agent_activity_logs from anon/,'anonymous activity-log access is explicitly revoked');
assert.match(security,/Exact database-access conflict/,'security conflict is documented');
assert.match(security,/Request Review/,'Google Review/Request Review overlap is documented');

assert.match(agent,/x-pac-agent-secret/,'agent webhook requires its own shared secret');
assert.match(agent,/SUPABASE_SERVICE_ROLE_KEY/,'service role is read only inside the server-side webhook');
assert.match(agent,/list_due_followups/,'agent webhook can return due follow-ups');
assert.match(agent,/list_completed_bookings/,'agent webhook reads real completed booking records');
assert.match(agent,/whatsapp_opt_in',true/,'due follow-ups require explicit recorded WhatsApp opt-in');
assert.match(agent,/op==='opt_out_whatsapp'/,'agent webhook exposes a secret-authenticated opt-out operation');
assert.match(agent,/whatsapp_opt_in:false[\s\S]*?whatsapp_opt_out_at:now[\s\S]*?next_followup_at:null/,'opt-out clears consent and pending follow-up dates');
assert.match(agent,/WHATSAPP_OPT_OUT/,'opt-out is written to the activity audit log');
assert.match(agent,/review_automation_approved:false/,'review automation stays disabled until owner approval');
assert.match(leadCapture,/TURNSTILE_SECRET_KEY/,'public lead capture requires server-side Turnstile verification');
assert.match(leadCapture,/cf-connecting-ip/,'public lead capture uses request IP for rate limiting');
assert.match(leadCapture,/whatsapp_opt_in:optIn/,'lead capture stores explicit consent rather than inferring it');
assert.match(leadCapture,/SUPABASE_SERVICE_ROLE_KEY/,'public lead insertion uses a server-only service credential');
assert.match(leadCapture,/new Set\(\['Vercel_Main','Vercel_Booking'\]\)/,'public browser capture accepts only the two verified Vercel website source values');
assert.doesNotMatch(leadCapture,/new Set\(\[[^\]]*Instagram_DM|new Set\(\[[^\]]*Local_Scraper/,'public browser capture cannot spoof Instagram or Local_Scraper integration sources');
assert.match(agent,/Instagram_DM/,'Instagram lead insertion is routed through the secret-authenticated server agent webhook');
assert.match(agent,/Local_Scraper/,'Local scraper insertion is routed through the secret-authenticated server agent webhook');
assert.doesNotMatch(connector,/SUPABASE_SERVICE_ROLE_KEY|service_role/i,'public website connector contains no service-role key');
assert.match(connector,/turnstile_token/,'public connector forwards the Turnstile verification token');
assert.match(connector,/captureBookingAfterSuccess/,'booking lead capture helper is designed for post-success use');

assert.match(compose,/n8nio\/n8n:3\.7\.5/,'local n8n stack pins the selected stable release');
assert.match(compose,/N8N_HOST: 0\.0\.0\.0/,'n8n binds inside the container as required');
assert.match(compose,/127\.0\.0\.1:/,'n8n and Evolution host ports are localhost-only');
assert.match(compose,/ollama\/ollama:/,'local Ollama model service is included');
assert.match(compose,/atendai\/evolution-api:v2\.1\.1/,'Evolution API is pinned');
assert.match(compose,/postgres:16-alpine/,'local PostgreSQL service is included');
assert.match(compose,/redis:7-alpine/,'local Redis service is included');
assert.doesNotMatch(compose,/\\\$\{/,'Docker Compose variables use valid interpolation syntax');
const serviceReleaseGate=serviceMigration.indexOf('do $release_gate$');
const serviceTempDdl=serviceMigration.indexOf('create temporary table');
assert.ok(serviceReleaseGate>=0&&serviceReleaseGate<serviceTempDdl,'service forward migration gate runs before temporary DDL');
assert.match(serviceMigration,/app\.pac_verified_backup_sha256/,'service migration requires verified backup evidence');
assert.match(serviceMigration,/app\.pac_staging_validation_sha256/,'service migration requires isolated staging evidence');
assert.match(serviceMigration,/app\.pac_backup_restore_verified/,'service migration requires a verified restore rehearsal');
assert.match(serviceMigration,/app\.pac_owner_approved_service_catalogue/,'service migration requires explicit Owner catalogue approval');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus six separately identified new catalogue entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
const serviceRollbackGate=serviceRollback.indexOf('do $release_gate$');
const serviceRollbackTempDdl=serviceRollback.indexOf('create temporary table');
assert.ok(serviceRollbackGate>=0&&serviceRollbackGate<serviceRollbackTempDdl,'service rollback gate runs before temporary DDL');
assert.match(serviceRollback,/app\.pac_verified_backup_sha256/,'service rollback requires verified backup evidence');
assert.match(serviceRollback,/app\.pac_staging_validation_sha256/,'service rollback requires isolated staging evidence');
assert.match(serviceRollback,/app\.pac_backup_restore_verified/,'service rollback requires a verified restore rehearsal');
assert.match(serviceRollback,/app\.pac_owner_approved_service_catalogue_rollback/,'service rollback requires separate Owner approval');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceTempDdl=serviceMigration.indexOf('create temporary table');
assert.ok(serviceReleaseGate>=0&&serviceReleaseGate<serviceTempDdl,'service migration release gate runs before temporary DDL');
assert.match(serviceMigration,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service migration requires the verified backup checksum');
assert.match(serviceMigration,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service migration requires isolated staging evidence');
assert.match(serviceMigration,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service migration requires a verified restore rehearsal');
assert.match(serviceMigration,/app\.pac_owner_approved_service_catalogue/,'service migration requires explicit Owner catalogue approval');
assert.match(serviceMigration,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service migration requires a verified backup');
assert.match(serviceMigration,/REPLACE_WITH_VERIFIED_OWNER_BACKUP_SHA256/,'service migration is stopped until backup checksum is supplied');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceRollbackTempDdl=serviceRollback.indexOf('create temporary table');
assert.ok(serviceRollbackGate>=0&&serviceRollbackGate<serviceRollbackTempDdl,'service rollback gate runs before temporary DDL');
assert.match(serviceRollback,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service rollback requires the verified backup checksum');
assert.match(serviceRollback,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service rollback requires isolated staging evidence');
assert.match(serviceRollback,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service rollback requires a verified restore rehearsal');
assert.match(serviceRollback,/app\.pac_owner_approved_service_catalogue_rollback/,'service rollback requires separate explicit Owner approval');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceTempDdl=serviceMigration.indexOf('create temporary table');
assert.ok(serviceReleaseGate>=0&&serviceReleaseGate<serviceTempDdl,'service migration release gate runs before temporary DDL');
assert.match(serviceMigration,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service migration requires the verified backup checksum');
assert.match(serviceMigration,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service migration requires isolated staging evidence');
assert.match(serviceMigration,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service migration requires a verified restore rehearsal');
assert.match(serviceMigration,/app\.pac_owner_approved_service_catalogue/,'service migration requires explicit Owner catalogue approval');
assert.match(serviceMigration,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service migration requires a verified backup');
assert.match(serviceMigration,/REPLACE_WITH_VERIFIED_OWNER_BACKUP_SHA256/,'service migration is stopped until backup checksum is supplied');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
)>=0&&aiMigration.indexOf('do $release_gate
assert.match(sql,/marketing_leads/,'AI Marketing SQL creates the requested lead table');
assert.match(sql,/agent_activity_logs/,'AI Marketing SQL creates the requested agent activity table');
assert.match(sql,/WHATSAPP_OPT_OUT/,'AI Marketing audit schema records explicit WhatsApp opt-outs');
assert.match(sql,/whatsapp_opt_in boolean not null default false/,'AI lead table defaults WhatsApp marketing consent to false');
assert.match(sql,/workspace_id uuid not null/,'AI Marketing tables are isolated by workspace');
assert.match(sql,/enable row level security/i,'AI Marketing tables enable RLS');
assert.match(sql,/alter publication supabase_realtime add table public\.marketing_leads/,'marketing leads are configured for Realtime');
assert.match(sql,/alter publication supabase_realtime add table public\.agent_activity_logs/,'agent activity is configured for Realtime');
assert.match(sql,/revoke all on table public\.marketing_leads from anon/,'anonymous table access is explicitly revoked');
assert.match(sql,/revoke all on table public\.agent_activity_logs from anon/,'anonymous activity-log access is explicitly revoked');
assert.match(security,/Exact database-access conflict/,'security conflict is documented');
assert.match(security,/Request Review/,'Google Review/Request Review overlap is documented');

assert.match(agent,/x-pac-agent-secret/,'agent webhook requires its own shared secret');
assert.match(agent,/SUPABASE_SERVICE_ROLE_KEY/,'service role is read only inside the server-side webhook');
assert.match(agent,/list_due_followups/,'agent webhook can return due follow-ups');
assert.match(agent,/list_completed_bookings/,'agent webhook reads real completed booking records');
assert.match(agent,/whatsapp_opt_in',true/,'due follow-ups require explicit recorded WhatsApp opt-in');
assert.match(agent,/op==='opt_out_whatsapp'/,'agent webhook exposes a secret-authenticated opt-out operation');
assert.match(agent,/whatsapp_opt_in:false[\s\S]*?whatsapp_opt_out_at:now[\s\S]*?next_followup_at:null/,'opt-out clears consent and pending follow-up dates');
assert.match(agent,/WHATSAPP_OPT_OUT/,'opt-out is written to the activity audit log');
assert.match(agent,/review_automation_approved:false/,'review automation stays disabled until owner approval');
assert.match(leadCapture,/TURNSTILE_SECRET_KEY/,'public lead capture requires server-side Turnstile verification');
assert.match(leadCapture,/cf-connecting-ip/,'public lead capture uses request IP for rate limiting');
assert.match(leadCapture,/whatsapp_opt_in:optIn/,'lead capture stores explicit consent rather than inferring it');
assert.match(leadCapture,/SUPABASE_SERVICE_ROLE_KEY/,'public lead insertion uses a server-only service credential');
assert.match(leadCapture,/new Set\(\['Vercel_Main','Vercel_Booking'\]\)/,'public browser capture accepts only the two verified Vercel website source values');
assert.doesNotMatch(leadCapture,/new Set\(\[[^\]]*Instagram_DM|new Set\(\[[^\]]*Local_Scraper/,'public browser capture cannot spoof Instagram or Local_Scraper integration sources');
assert.match(agent,/Instagram_DM/,'Instagram lead insertion is routed through the secret-authenticated server agent webhook');
assert.match(agent,/Local_Scraper/,'Local scraper insertion is routed through the secret-authenticated server agent webhook');
assert.doesNotMatch(connector,/SUPABASE_SERVICE_ROLE_KEY|service_role/i,'public website connector contains no service-role key');
assert.match(connector,/turnstile_token/,'public connector forwards the Turnstile verification token');
assert.match(connector,/captureBookingAfterSuccess/,'booking lead capture helper is designed for post-success use');

assert.match(compose,/n8nio\/n8n:3\.7\.5/,'local n8n stack pins the selected stable release');
assert.match(compose,/N8N_HOST: 0\.0\.0\.0/,'n8n binds inside the container as required');
assert.match(compose,/127\.0\.0\.1:/,'n8n and Evolution host ports are localhost-only');
assert.match(compose,/ollama\/ollama:/,'local Ollama model service is included');
assert.match(compose,/atendai\/evolution-api:v2\.1\.1/,'Evolution API is pinned');
assert.match(compose,/postgres:16-alpine/,'local PostgreSQL service is included');
assert.match(compose,/redis:7-alpine/,'local Redis service is included');
assert.doesNotMatch(compose,/\\\$\{/,'Docker Compose variables use valid interpolation syntax');
const serviceReleaseGate=serviceMigration.indexOf('do $release_gate
assert.match(serviceMigration,/REPLACE_WITH_VERIFIED_OWNER_BACKUP_SHA256/,'service migration is stopped until backup checksum is supplied');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
const serviceRollbackGate=serviceRollback.indexOf('do $release_gate
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceTempDdl=serviceMigration.indexOf('create temporary table');
assert.ok(serviceReleaseGate>=0&&serviceReleaseGate<serviceTempDdl,'service migration release gate runs before temporary DDL');
assert.match(serviceMigration,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service migration requires the verified backup checksum');
assert.match(serviceMigration,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service migration requires isolated staging evidence');
assert.match(serviceMigration,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service migration requires a verified restore rehearsal');
assert.match(serviceMigration,/app\.pac_owner_approved_service_catalogue/,'service migration requires explicit Owner catalogue approval');
assert.match(serviceMigration,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service migration requires a verified backup');
assert.match(serviceMigration,/REPLACE_WITH_VERIFIED_OWNER_BACKUP_SHA256/,'service migration is stopped until backup checksum is supplied');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceRollbackTempDdl=serviceRollback.indexOf('create temporary table');
assert.ok(serviceRollbackGate>=0&&serviceRollbackGate<serviceRollbackTempDdl,'service rollback gate runs before temporary DDL');
assert.match(serviceRollback,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service rollback requires the verified backup checksum');
assert.match(serviceRollback,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service rollback requires isolated staging evidence');
assert.match(serviceRollback,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service rollback requires a verified restore rehearsal');
assert.match(serviceRollback,/app\.pac_owner_approved_service_catalogue_rollback/,'service rollback requires separate explicit Owner approval');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceTempDdl=serviceMigration.indexOf('create temporary table');
assert.ok(serviceReleaseGate>=0&&serviceReleaseGate<serviceTempDdl,'service migration release gate runs before temporary DDL');
assert.match(serviceMigration,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service migration requires the verified backup checksum');
assert.match(serviceMigration,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service migration requires isolated staging evidence');
assert.match(serviceMigration,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service migration requires a verified restore rehearsal');
assert.match(serviceMigration,/app\.pac_owner_approved_service_catalogue/,'service migration requires explicit Owner catalogue approval');
assert.match(serviceMigration,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service migration requires a verified backup');
assert.match(serviceMigration,/REPLACE_WITH_VERIFIED_OWNER_BACKUP_SHA256/,'service migration is stopped until backup checksum is supplied');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
)<aiMigration.indexOf('create table if not exists public.marketing_leads'),'AI CRM migration release gate executes before the first table DDL');
assert.match(aiMigration,/app\.pac_verified_backup_sha256/,'AI CRM migration requires verified backup evidence');
assert.match(aiMigration,/app\.pac_staging_validation_sha256/,'AI CRM migration requires isolated staging evidence');
assert.match(aiMigration,/app\.pac_backup_restore_verified/,'AI CRM migration requires successful restore rehearsal');
assert.match(aiMigration,/app\.pac_owner_approved_secure_lead_model/,'AI CRM migration requires Owner approval of the least-privilege access model');
assert.match(aiMigration,/WHATSAPP_OPT_OUT/,'AI CRM schema supports opt-out audit events');
assert.match(sql,/do \\$release_gate\\$/,'AI Marketing SQL uses a fail-closed release gate');
assert.match(sql,/app\\.pac_verified_backup_sha256/,'AI Marketing SQL requires verified backup evidence');
assert.match(sql,/app\\.pac_staging_validation_sha256/,'AI Marketing SQL requires isolated staging evidence');
assert.match(sql,/app\\.pac_backup_restore_verified/,'AI Marketing SQL requires verified restore rehearsal');
assert.match(sql,/app\\.pac_owner_approved_secure_lead_model/,'AI Marketing SQL requires explicit Owner approval of the security model');
assert.match(sql,/washdesk_owner_opt_out_whatsapp/,'AI Marketing SQL includes the Owner-only WhatsApp opt-out RPC');
assert.match(sql,/washdesk_owner_update_crm_lead_status/,'AI Marketing SQL includes the atomic Owner lead-status and activity RPC');
assert.match(sql,/marketing_leads/,'AI Marketing SQL creates the requested lead table');
assert.match(sql,/agent_activity_logs/,'AI Marketing SQL creates the requested agent activity table');
assert.match(sql,/WHATSAPP_OPT_OUT/,'AI Marketing audit schema records explicit WhatsApp opt-outs');
assert.match(sql,/whatsapp_opt_in boolean not null default false/,'AI lead table defaults WhatsApp marketing consent to false');
assert.match(sql,/workspace_id uuid not null/,'AI Marketing tables are isolated by workspace');
assert.match(sql,/enable row level security/i,'AI Marketing tables enable RLS');
assert.match(sql,/alter publication supabase_realtime add table public\.marketing_leads/,'marketing leads are configured for Realtime');
assert.match(sql,/alter publication supabase_realtime add table public\.agent_activity_logs/,'agent activity is configured for Realtime');
assert.match(sql,/revoke all on table public\.marketing_leads from anon/,'anonymous table access is explicitly revoked');
assert.match(sql,/revoke all on table public\.agent_activity_logs from anon/,'anonymous activity-log access is explicitly revoked');
assert.match(security,/Exact database-access conflict/,'security conflict is documented');
assert.match(security,/Request Review/,'Google Review/Request Review overlap is documented');

assert.match(agent,/x-pac-agent-secret/,'agent webhook requires its own shared secret');
assert.match(agent,/SUPABASE_SERVICE_ROLE_KEY/,'service role is read only inside the server-side webhook');
assert.match(agent,/list_due_followups/,'agent webhook can return due follow-ups');
assert.match(agent,/list_completed_bookings/,'agent webhook reads real completed booking records');
assert.match(agent,/whatsapp_opt_in',true/,'due follow-ups require explicit recorded WhatsApp opt-in');
assert.match(agent,/op==='opt_out_whatsapp'/,'agent webhook exposes a secret-authenticated opt-out operation');
assert.match(agent,/whatsapp_opt_in:false[\s\S]*?whatsapp_opt_out_at:now[\s\S]*?next_followup_at:null/,'opt-out clears consent and pending follow-up dates');
assert.match(agent,/WHATSAPP_OPT_OUT/,'opt-out is written to the activity audit log');
assert.match(agent,/review_automation_approved:false/,'review automation stays disabled until owner approval');
assert.match(leadCapture,/TURNSTILE_SECRET_KEY/,'public lead capture requires server-side Turnstile verification');
assert.match(leadCapture,/cf-connecting-ip/,'public lead capture uses request IP for rate limiting');
assert.match(leadCapture,/whatsapp_opt_in:optIn/,'lead capture stores explicit consent rather than inferring it');
assert.match(leadCapture,/SUPABASE_SERVICE_ROLE_KEY/,'public lead insertion uses a server-only service credential');
assert.match(leadCapture,/new Set\(\['Vercel_Main','Vercel_Booking'\]\)/,'public browser capture accepts only the two verified Vercel website source values');
assert.doesNotMatch(leadCapture,/new Set\(\[[^\]]*Instagram_DM|new Set\(\[[^\]]*Local_Scraper/,'public browser capture cannot spoof Instagram or Local_Scraper integration sources');
assert.match(agent,/Instagram_DM/,'Instagram lead insertion is routed through the secret-authenticated server agent webhook');
assert.match(agent,/Local_Scraper/,'Local scraper insertion is routed through the secret-authenticated server agent webhook');
assert.doesNotMatch(connector,/SUPABASE_SERVICE_ROLE_KEY|service_role/i,'public website connector contains no service-role key');
assert.match(connector,/turnstile_token/,'public connector forwards the Turnstile verification token');
assert.match(connector,/captureBookingAfterSuccess/,'booking lead capture helper is designed for post-success use');

assert.match(compose,/n8nio\/n8n:3\.7\.5/,'local n8n stack pins the selected stable release');
assert.match(compose,/N8N_HOST: 0\.0\.0\.0/,'n8n binds inside the container as required');
assert.match(compose,/127\.0\.0\.1:/,'n8n and Evolution host ports are localhost-only');
assert.match(compose,/ollama\/ollama:/,'local Ollama model service is included');
assert.match(compose,/atendai\/evolution-api:v2\.1\.1/,'Evolution API is pinned');
assert.match(compose,/postgres:16-alpine/,'local PostgreSQL service is included');
assert.match(compose,/redis:7-alpine/,'local Redis service is included');
assert.doesNotMatch(compose,/\\\$\{/,'Docker Compose variables use valid interpolation syntax');
const serviceReleaseGate=serviceMigration.indexOf('do $release_gate
assert.match(serviceMigration,/REPLACE_WITH_VERIFIED_OWNER_BACKUP_SHA256/,'service migration is stopped until backup checksum is supplied');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
const serviceRollbackGate=serviceRollback.indexOf('do $release_gate
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceTempDdl=serviceMigration.indexOf('create temporary table');
assert.ok(serviceReleaseGate>=0&&serviceReleaseGate<serviceTempDdl,'service migration release gate runs before temporary DDL');
assert.match(serviceMigration,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service migration requires the verified backup checksum');
assert.match(serviceMigration,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service migration requires isolated staging evidence');
assert.match(serviceMigration,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service migration requires a verified restore rehearsal');
assert.match(serviceMigration,/app\.pac_owner_approved_service_catalogue/,'service migration requires explicit Owner catalogue approval');
assert.match(serviceMigration,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service migration requires a verified backup');
assert.match(serviceMigration,/REPLACE_WITH_VERIFIED_OWNER_BACKUP_SHA256/,'service migration is stopped until backup checksum is supplied');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceRollbackTempDdl=serviceRollback.indexOf('create temporary table');
assert.ok(serviceRollbackGate>=0&&serviceRollbackGate<serviceRollbackTempDdl,'service rollback gate runs before temporary DDL');
assert.match(serviceRollback,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service rollback requires the verified backup checksum');
assert.match(serviceRollback,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service rollback requires isolated staging evidence');
assert.match(serviceRollback,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service rollback requires a verified restore rehearsal');
assert.match(serviceRollback,/app\.pac_owner_approved_service_catalogue_rollback/,'service rollback requires separate explicit Owner approval');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceTempDdl=serviceMigration.indexOf('create temporary table');
assert.ok(serviceReleaseGate>=0&&serviceReleaseGate<serviceTempDdl,'service migration release gate runs before temporary DDL');
assert.match(serviceMigration,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service migration requires the verified backup checksum');
assert.match(serviceMigration,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service migration requires isolated staging evidence');
assert.match(serviceMigration,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service migration requires a verified restore rehearsal');
assert.match(serviceMigration,/app\.pac_owner_approved_service_catalogue/,'service migration requires explicit Owner catalogue approval');
assert.match(serviceMigration,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service migration requires a verified backup');
assert.match(serviceMigration,/REPLACE_WITH_VERIFIED_OWNER_BACKUP_SHA256/,'service migration is stopped until backup checksum is supplied');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
)>=0&&aiMigration.indexOf('do $release_gateassert.match(sql,/marketing_leads/,'AI Marketing SQL creates the requested lead table');
assert.match(sql,/agent_activity_logs/,'AI Marketing SQL creates the requested agent activity table');
assert.match(sql,/WHATSAPP_OPT_OUT/,'AI Marketing audit schema records explicit WhatsApp opt-outs');
assert.match(sql,/whatsapp_opt_in boolean not null default false/,'AI lead table defaults WhatsApp marketing consent to false');
assert.match(sql,/workspace_id uuid not null/,'AI Marketing tables are isolated by workspace');
assert.match(sql,/enable row level security/i,'AI Marketing tables enable RLS');
assert.match(sql,/alter publication supabase_realtime add table public\.marketing_leads/,'marketing leads are configured for Realtime');
assert.match(sql,/alter publication supabase_realtime add table public\.agent_activity_logs/,'agent activity is configured for Realtime');
assert.match(sql,/revoke all on table public\.marketing_leads from anon/,'anonymous table access is explicitly revoked');
assert.match(sql,/revoke all on table public\.agent_activity_logs from anon/,'anonymous activity-log access is explicitly revoked');
assert.match(security,/Exact database-access conflict/,'security conflict is documented');
assert.match(security,/Request Review/,'Google Review/Request Review overlap is documented');

assert.match(agent,/x-pac-agent-secret/,'agent webhook requires its own shared secret');
assert.match(agent,/SUPABASE_SERVICE_ROLE_KEY/,'service role is read only inside the server-side webhook');
assert.match(agent,/list_due_followups/,'agent webhook can return due follow-ups');
assert.match(agent,/list_completed_bookings/,'agent webhook reads real completed booking records');
assert.match(agent,/whatsapp_opt_in',true/,'due follow-ups require explicit recorded WhatsApp opt-in');
assert.match(agent,/op==='opt_out_whatsapp'/,'agent webhook exposes a secret-authenticated opt-out operation');
assert.match(agent,/whatsapp_opt_in:false[\s\S]*?whatsapp_opt_out_at:now[\s\S]*?next_followup_at:null/,'opt-out clears consent and pending follow-up dates');
assert.match(agent,/WHATSAPP_OPT_OUT/,'opt-out is written to the activity audit log');
assert.match(agent,/review_automation_approved:false/,'review automation stays disabled until owner approval');
assert.match(leadCapture,/TURNSTILE_SECRET_KEY/,'public lead capture requires server-side Turnstile verification');
assert.match(leadCapture,/cf-connecting-ip/,'public lead capture uses request IP for rate limiting');
assert.match(leadCapture,/whatsapp_opt_in:optIn/,'lead capture stores explicit consent rather than inferring it');
assert.match(leadCapture,/SUPABASE_SERVICE_ROLE_KEY/,'public lead insertion uses a server-only service credential');
assert.match(leadCapture,/new Set\(\['Vercel_Main','Vercel_Booking'\]\)/,'public browser capture accepts only the two verified Vercel website source values');
assert.doesNotMatch(leadCapture,/new Set\(\[[^\]]*Instagram_DM|new Set\(\[[^\]]*Local_Scraper/,'public browser capture cannot spoof Instagram or Local_Scraper integration sources');
assert.match(agent,/Instagram_DM/,'Instagram lead insertion is routed through the secret-authenticated server agent webhook');
assert.match(agent,/Local_Scraper/,'Local scraper insertion is routed through the secret-authenticated server agent webhook');
assert.doesNotMatch(connector,/SUPABASE_SERVICE_ROLE_KEY|service_role/i,'public website connector contains no service-role key');
assert.match(connector,/turnstile_token/,'public connector forwards the Turnstile verification token');
assert.match(connector,/captureBookingAfterSuccess/,'booking lead capture helper is designed for post-success use');

assert.match(compose,/n8nio\/n8n:3\.7\.5/,'local n8n stack pins the selected stable release');
assert.match(compose,/N8N_HOST: 0\.0\.0\.0/,'n8n binds inside the container as required');
assert.match(compose,/127\.0\.0\.1:/,'n8n and Evolution host ports are localhost-only');
assert.match(compose,/ollama\/ollama:/,'local Ollama model service is included');
assert.match(compose,/atendai\/evolution-api:v2\.1\.1/,'Evolution API is pinned');
assert.match(compose,/postgres:16-alpine/,'local PostgreSQL service is included');
assert.match(compose,/redis:7-alpine/,'local Redis service is included');
assert.doesNotMatch(compose,/\\\$\{/,'Docker Compose variables use valid interpolation syntax');
const serviceReleaseGate=serviceMigration.indexOf('do $release_gate
assert.match(serviceMigration,/REPLACE_WITH_VERIFIED_OWNER_BACKUP_SHA256/,'service migration is stopped until backup checksum is supplied');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
const serviceRollbackGate=serviceRollback.indexOf('do $release_gate
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceTempDdl=serviceMigration.indexOf('create temporary table');
assert.ok(serviceReleaseGate>=0&&serviceReleaseGate<serviceTempDdl,'service migration release gate runs before temporary DDL');
assert.match(serviceMigration,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service migration requires the verified backup checksum');
assert.match(serviceMigration,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service migration requires isolated staging evidence');
assert.match(serviceMigration,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service migration requires a verified restore rehearsal');
assert.match(serviceMigration,/app\.pac_owner_approved_service_catalogue/,'service migration requires explicit Owner catalogue approval');
assert.match(serviceMigration,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service migration requires a verified backup');
assert.match(serviceMigration,/REPLACE_WITH_VERIFIED_OWNER_BACKUP_SHA256/,'service migration is stopped until backup checksum is supplied');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceRollbackTempDdl=serviceRollback.indexOf('create temporary table');
assert.ok(serviceRollbackGate>=0&&serviceRollbackGate<serviceRollbackTempDdl,'service rollback gate runs before temporary DDL');
assert.match(serviceRollback,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service rollback requires the verified backup checksum');
assert.match(serviceRollback,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service rollback requires isolated staging evidence');
assert.match(serviceRollback,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service rollback requires a verified restore rehearsal');
assert.match(serviceRollback,/app\.pac_owner_approved_service_catalogue_rollback/,'service rollback requires separate explicit Owner approval');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceTempDdl=serviceMigration.indexOf('create temporary table');
assert.ok(serviceReleaseGate>=0&&serviceReleaseGate<serviceTempDdl,'service migration release gate runs before temporary DDL');
assert.match(serviceMigration,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service migration requires the verified backup checksum');
assert.match(serviceMigration,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service migration requires isolated staging evidence');
assert.match(serviceMigration,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service migration requires a verified restore rehearsal');
assert.match(serviceMigration,/app\.pac_owner_approved_service_catalogue/,'service migration requires explicit Owner catalogue approval');
assert.match(serviceMigration,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service migration requires a verified backup');
assert.match(serviceMigration,/REPLACE_WITH_VERIFIED_OWNER_BACKUP_SHA256/,'service migration is stopped until backup checksum is supplied');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
)>=0&&aiMigration.indexOf('do $release_gate
assert.match(sql,/marketing_leads/,'AI Marketing SQL creates the requested lead table');
assert.match(sql,/agent_activity_logs/,'AI Marketing SQL creates the requested agent activity table');
assert.match(sql,/WHATSAPP_OPT_OUT/,'AI Marketing audit schema records explicit WhatsApp opt-outs');
assert.match(sql,/whatsapp_opt_in boolean not null default false/,'AI lead table defaults WhatsApp marketing consent to false');
assert.match(sql,/workspace_id uuid not null/,'AI Marketing tables are isolated by workspace');
assert.match(sql,/enable row level security/i,'AI Marketing tables enable RLS');
assert.match(sql,/alter publication supabase_realtime add table public\.marketing_leads/,'marketing leads are configured for Realtime');
assert.match(sql,/alter publication supabase_realtime add table public\.agent_activity_logs/,'agent activity is configured for Realtime');
assert.match(sql,/revoke all on table public\.marketing_leads from anon/,'anonymous table access is explicitly revoked');
assert.match(sql,/revoke all on table public\.agent_activity_logs from anon/,'anonymous activity-log access is explicitly revoked');
assert.match(security,/Exact database-access conflict/,'security conflict is documented');
assert.match(security,/Request Review/,'Google Review/Request Review overlap is documented');

assert.match(agent,/x-pac-agent-secret/,'agent webhook requires its own shared secret');
assert.match(agent,/SUPABASE_SERVICE_ROLE_KEY/,'service role is read only inside the server-side webhook');
assert.match(agent,/list_due_followups/,'agent webhook can return due follow-ups');
assert.match(agent,/list_completed_bookings/,'agent webhook reads real completed booking records');
assert.match(agent,/whatsapp_opt_in',true/,'due follow-ups require explicit recorded WhatsApp opt-in');
assert.match(agent,/op==='opt_out_whatsapp'/,'agent webhook exposes a secret-authenticated opt-out operation');
assert.match(agent,/whatsapp_opt_in:false[\s\S]*?whatsapp_opt_out_at:now[\s\S]*?next_followup_at:null/,'opt-out clears consent and pending follow-up dates');
assert.match(agent,/WHATSAPP_OPT_OUT/,'opt-out is written to the activity audit log');
assert.match(agent,/review_automation_approved:false/,'review automation stays disabled until owner approval');
assert.match(leadCapture,/TURNSTILE_SECRET_KEY/,'public lead capture requires server-side Turnstile verification');
assert.match(leadCapture,/cf-connecting-ip/,'public lead capture uses request IP for rate limiting');
assert.match(leadCapture,/whatsapp_opt_in:optIn/,'lead capture stores explicit consent rather than inferring it');
assert.match(leadCapture,/SUPABASE_SERVICE_ROLE_KEY/,'public lead insertion uses a server-only service credential');
assert.match(leadCapture,/new Set\(\['Vercel_Main','Vercel_Booking'\]\)/,'public browser capture accepts only the two verified Vercel website source values');
assert.doesNotMatch(leadCapture,/new Set\(\[[^\]]*Instagram_DM|new Set\(\[[^\]]*Local_Scraper/,'public browser capture cannot spoof Instagram or Local_Scraper integration sources');
assert.match(agent,/Instagram_DM/,'Instagram lead insertion is routed through the secret-authenticated server agent webhook');
assert.match(agent,/Local_Scraper/,'Local scraper insertion is routed through the secret-authenticated server agent webhook');
assert.doesNotMatch(connector,/SUPABASE_SERVICE_ROLE_KEY|service_role/i,'public website connector contains no service-role key');
assert.match(connector,/turnstile_token/,'public connector forwards the Turnstile verification token');
assert.match(connector,/captureBookingAfterSuccess/,'booking lead capture helper is designed for post-success use');

assert.match(compose,/n8nio\/n8n:3\.7\.5/,'local n8n stack pins the selected stable release');
assert.match(compose,/N8N_HOST: 0\.0\.0\.0/,'n8n binds inside the container as required');
assert.match(compose,/127\.0\.0\.1:/,'n8n and Evolution host ports are localhost-only');
assert.match(compose,/ollama\/ollama:/,'local Ollama model service is included');
assert.match(compose,/atendai\/evolution-api:v2\.1\.1/,'Evolution API is pinned');
assert.match(compose,/postgres:16-alpine/,'local PostgreSQL service is included');
assert.match(compose,/redis:7-alpine/,'local Redis service is included');
assert.doesNotMatch(compose,/\\\$\{/,'Docker Compose variables use valid interpolation syntax');
const serviceReleaseGate=serviceMigration.indexOf('do $release_gate
assert.match(serviceMigration,/REPLACE_WITH_VERIFIED_OWNER_BACKUP_SHA256/,'service migration is stopped until backup checksum is supplied');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
const serviceRollbackGate=serviceRollback.indexOf('do $release_gate
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceTempDdl=serviceMigration.indexOf('create temporary table');
assert.ok(serviceReleaseGate>=0&&serviceReleaseGate<serviceTempDdl,'service migration release gate runs before temporary DDL');
assert.match(serviceMigration,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service migration requires the verified backup checksum');
assert.match(serviceMigration,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service migration requires isolated staging evidence');
assert.match(serviceMigration,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service migration requires a verified restore rehearsal');
assert.match(serviceMigration,/app\.pac_owner_approved_service_catalogue/,'service migration requires explicit Owner catalogue approval');
assert.match(serviceMigration,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service migration requires a verified backup');
assert.match(serviceMigration,/REPLACE_WITH_VERIFIED_OWNER_BACKUP_SHA256/,'service migration is stopped until backup checksum is supplied');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceRollbackTempDdl=serviceRollback.indexOf('create temporary table');
assert.ok(serviceRollbackGate>=0&&serviceRollbackGate<serviceRollbackTempDdl,'service rollback gate runs before temporary DDL');
assert.match(serviceRollback,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service rollback requires the verified backup checksum');
assert.match(serviceRollback,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service rollback requires isolated staging evidence');
assert.match(serviceRollback,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service rollback requires a verified restore rehearsal');
assert.match(serviceRollback,/app\.pac_owner_approved_service_catalogue_rollback/,'service rollback requires separate explicit Owner approval');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceTempDdl=serviceMigration.indexOf('create temporary table');
assert.ok(serviceReleaseGate>=0&&serviceReleaseGate<serviceTempDdl,'service migration release gate runs before temporary DDL');
assert.match(serviceMigration,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service migration requires the verified backup checksum');
assert.match(serviceMigration,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service migration requires isolated staging evidence');
assert.match(serviceMigration,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service migration requires a verified restore rehearsal');
assert.match(serviceMigration,/app\.pac_owner_approved_service_catalogue/,'service migration requires explicit Owner catalogue approval');
assert.match(serviceMigration,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service migration requires a verified backup');
assert.match(serviceMigration,/REPLACE_WITH_VERIFIED_OWNER_BACKUP_SHA256/,'service migration is stopped until backup checksum is supplied');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
)<aiMigration.indexOf('create table if not exists public.marketing_leads'),'AI CRM migration release gate executes before the first table DDL');
assert.match(aiMigration,/app\.pac_verified_backup_sha256/,'AI CRM migration requires verified backup evidence');
assert.match(aiMigration,/app\.pac_staging_validation_sha256/,'AI CRM migration requires isolated staging evidence');
assert.match(aiMigration,/app\.pac_backup_restore_verified/,'AI CRM migration requires successful restore rehearsal');
assert.match(aiMigration,/app\.pac_owner_approved_secure_lead_model/,'AI CRM migration requires Owner approval of the least-privilege access model');
assert.match(aiMigration,/WHATSAPP_OPT_OUT/,'AI CRM schema supports opt-out audit events');
assert.match(sql,/do \\$release_gate\\$/,'AI Marketing SQL uses a fail-closed release gate');
assert.match(sql,/app\\.pac_verified_backup_sha256/,'AI Marketing SQL requires verified backup evidence');
assert.match(sql,/app\\.pac_staging_validation_sha256/,'AI Marketing SQL requires isolated staging evidence');
assert.match(sql,/app\\.pac_backup_restore_verified/,'AI Marketing SQL requires verified restore rehearsal');
assert.match(sql,/app\\.pac_owner_approved_secure_lead_model/,'AI Marketing SQL requires explicit Owner approval of the security model');
assert.match(sql,/washdesk_owner_opt_out_whatsapp/,'AI Marketing SQL includes the Owner-only WhatsApp opt-out RPC');
assert.match(sql,/washdesk_owner_update_crm_lead_status/,'AI Marketing SQL includes the atomic Owner lead-status and activity RPC');
assert.match(sql,/marketing_leads/,'AI Marketing SQL creates the requested lead table');
assert.match(sql,/agent_activity_logs/,'AI Marketing SQL creates the requested agent activity table');
assert.match(sql,/WHATSAPP_OPT_OUT/,'AI Marketing audit schema records explicit WhatsApp opt-outs');
assert.match(sql,/whatsapp_opt_in boolean not null default false/,'AI lead table defaults WhatsApp marketing consent to false');
assert.match(sql,/workspace_id uuid not null/,'AI Marketing tables are isolated by workspace');
assert.match(sql,/enable row level security/i,'AI Marketing tables enable RLS');
assert.match(sql,/alter publication supabase_realtime add table public\.marketing_leads/,'marketing leads are configured for Realtime');
assert.match(sql,/alter publication supabase_realtime add table public\.agent_activity_logs/,'agent activity is configured for Realtime');
assert.match(sql,/revoke all on table public\.marketing_leads from anon/,'anonymous table access is explicitly revoked');
assert.match(sql,/revoke all on table public\.agent_activity_logs from anon/,'anonymous activity-log access is explicitly revoked');
assert.match(security,/Exact database-access conflict/,'security conflict is documented');
assert.match(security,/Request Review/,'Google Review/Request Review overlap is documented');

assert.match(agent,/x-pac-agent-secret/,'agent webhook requires its own shared secret');
assert.match(agent,/SUPABASE_SERVICE_ROLE_KEY/,'service role is read only inside the server-side webhook');
assert.match(agent,/list_due_followups/,'agent webhook can return due follow-ups');
assert.match(agent,/list_completed_bookings/,'agent webhook reads real completed booking records');
assert.match(agent,/whatsapp_opt_in',true/,'due follow-ups require explicit recorded WhatsApp opt-in');
assert.match(agent,/op==='opt_out_whatsapp'/,'agent webhook exposes a secret-authenticated opt-out operation');
assert.match(agent,/whatsapp_opt_in:false[\s\S]*?whatsapp_opt_out_at:now[\s\S]*?next_followup_at:null/,'opt-out clears consent and pending follow-up dates');
assert.match(agent,/WHATSAPP_OPT_OUT/,'opt-out is written to the activity audit log');
assert.match(agent,/review_automation_approved:false/,'review automation stays disabled until owner approval');
assert.match(leadCapture,/TURNSTILE_SECRET_KEY/,'public lead capture requires server-side Turnstile verification');
assert.match(leadCapture,/cf-connecting-ip/,'public lead capture uses request IP for rate limiting');
assert.match(leadCapture,/whatsapp_opt_in:optIn/,'lead capture stores explicit consent rather than inferring it');
assert.match(leadCapture,/SUPABASE_SERVICE_ROLE_KEY/,'public lead insertion uses a server-only service credential');
assert.match(leadCapture,/new Set\(\['Vercel_Main','Vercel_Booking'\]\)/,'public browser capture accepts only the two verified Vercel website source values');
assert.doesNotMatch(leadCapture,/new Set\(\[[^\]]*Instagram_DM|new Set\(\[[^\]]*Local_Scraper/,'public browser capture cannot spoof Instagram or Local_Scraper integration sources');
assert.match(agent,/Instagram_DM/,'Instagram lead insertion is routed through the secret-authenticated server agent webhook');
assert.match(agent,/Local_Scraper/,'Local scraper insertion is routed through the secret-authenticated server agent webhook');
assert.doesNotMatch(connector,/SUPABASE_SERVICE_ROLE_KEY|service_role/i,'public website connector contains no service-role key');
assert.match(connector,/turnstile_token/,'public connector forwards the Turnstile verification token');
assert.match(connector,/captureBookingAfterSuccess/,'booking lead capture helper is designed for post-success use');

assert.match(compose,/n8nio\/n8n:3\.7\.5/,'local n8n stack pins the selected stable release');
assert.match(compose,/N8N_HOST: 0\.0\.0\.0/,'n8n binds inside the container as required');
assert.match(compose,/127\.0\.0\.1:/,'n8n and Evolution host ports are localhost-only');
assert.match(compose,/ollama\/ollama:/,'local Ollama model service is included');
assert.match(compose,/atendai\/evolution-api:v2\.1\.1/,'Evolution API is pinned');
assert.match(compose,/postgres:16-alpine/,'local PostgreSQL service is included');
assert.match(compose,/redis:7-alpine/,'local Redis service is included');
assert.doesNotMatch(compose,/\\\$\{/,'Docker Compose variables use valid interpolation syntax');
const serviceReleaseGate=serviceMigration.indexOf('do $release_gate
assert.match(serviceMigration,/REPLACE_WITH_VERIFIED_OWNER_BACKUP_SHA256/,'service migration is stopped until backup checksum is supplied');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
const serviceRollbackGate=serviceRollback.indexOf('do $release_gate
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceTempDdl=serviceMigration.indexOf('create temporary table');
assert.ok(serviceReleaseGate>=0&&serviceReleaseGate<serviceTempDdl,'service migration release gate runs before temporary DDL');
assert.match(serviceMigration,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service migration requires the verified backup checksum');
assert.match(serviceMigration,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service migration requires isolated staging evidence');
assert.match(serviceMigration,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service migration requires a verified restore rehearsal');
assert.match(serviceMigration,/app\.pac_owner_approved_service_catalogue/,'service migration requires explicit Owner catalogue approval');
assert.match(serviceMigration,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service migration requires a verified backup');
assert.match(serviceMigration,/REPLACE_WITH_VERIFIED_OWNER_BACKUP_SHA256/,'service migration is stopped until backup checksum is supplied');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceRollbackTempDdl=serviceRollback.indexOf('create temporary table');
assert.ok(serviceRollbackGate>=0&&serviceRollbackGate<serviceRollbackTempDdl,'service rollback gate runs before temporary DDL');
assert.match(serviceRollback,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service rollback requires the verified backup checksum');
assert.match(serviceRollback,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service rollback requires isolated staging evidence');
assert.match(serviceRollback,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service rollback requires a verified restore rehearsal');
assert.match(serviceRollback,/app\.pac_owner_approved_service_catalogue_rollback/,'service rollback requires separate explicit Owner approval');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceTempDdl=serviceMigration.indexOf('create temporary table');
assert.ok(serviceReleaseGate>=0&&serviceReleaseGate<serviceTempDdl,'service migration release gate runs before temporary DDL');
assert.match(serviceMigration,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service migration requires the verified backup checksum');
assert.match(serviceMigration,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service migration requires isolated staging evidence');
assert.match(serviceMigration,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service migration requires a verified restore rehearsal');
assert.match(serviceMigration,/app\.pac_owner_approved_service_catalogue/,'service migration requires explicit Owner catalogue approval');
assert.match(serviceMigration,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service migration requires a verified backup');
assert.match(serviceMigration,/REPLACE_WITH_VERIFIED_OWNER_BACKUP_SHA256/,'service migration is stopped until backup checksum is supplied');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
)<aiMigration.indexOf('create table if not exists public.marketing_leads'),'AI CRM release gate runs before the first table DDL');
assert.match(aiMigration,/app\.pac_verified_backup_sha256/,'AI CRM migration requires verified backup evidence');
assert.match(aiMigration,/app\.pac_staging_validation_sha256/,'AI CRM migration requires isolated staging evidence');
assert.match(aiMigration,/app\.pac_backup_restore_verified/,'AI CRM migration requires successful restore rehearsal');
assert.match(aiMigration,/app\.pac_owner_approved_secure_lead_model/,'AI CRM migration requires Owner approval of the least-privilege access model');
assert.match(sql,/marketing_leads/,'AI Marketing SQL creates the requested lead table');
assert.match(sql,/agent_activity_logs/,'AI Marketing SQL creates the requested agent activity table');
assert.match(sql,/WHATSAPP_OPT_OUT/,'AI Marketing audit schema records explicit WhatsApp opt-outs');
assert.match(sql,/whatsapp_opt_in boolean not null default false/,'AI lead table defaults WhatsApp marketing consent to false');
assert.match(sql,/workspace_id uuid not null/,'AI Marketing tables are isolated by workspace');
assert.match(sql,/enable row level security/i,'AI Marketing tables enable RLS');
assert.match(sql,/alter publication supabase_realtime add table public\.marketing_leads/,'marketing leads are configured for Realtime');
assert.match(sql,/alter publication supabase_realtime add table public\.agent_activity_logs/,'agent activity is configured for Realtime');
assert.match(sql,/revoke all on table public\.marketing_leads from anon/,'anonymous table access is explicitly revoked');
assert.match(sql,/revoke all on table public\.agent_activity_logs from anon/,'anonymous activity-log access is explicitly revoked');
assert.match(security,/Exact database-access conflict/,'security conflict is documented');
assert.match(security,/Request Review/,'Google Review/Request Review overlap is documented');

assert.match(agent,/x-pac-agent-secret/,'agent webhook requires its own shared secret');
assert.match(agent,/SUPABASE_SERVICE_ROLE_KEY/,'service role is read only inside the server-side webhook');
assert.match(agent,/list_due_followups/,'agent webhook can return due follow-ups');
assert.match(agent,/list_completed_bookings/,'agent webhook reads real completed booking records');
assert.match(agent,/whatsapp_opt_in',true/,'due follow-ups require explicit recorded WhatsApp opt-in');
assert.match(agent,/op==='opt_out_whatsapp'/,'agent webhook exposes a secret-authenticated opt-out operation');
assert.match(agent,/whatsapp_opt_in:false[\s\S]*?whatsapp_opt_out_at:now[\s\S]*?next_followup_at:null/,'opt-out clears consent and pending follow-up dates');
assert.match(agent,/WHATSAPP_OPT_OUT/,'opt-out is written to the activity audit log');
assert.match(agent,/review_automation_approved:false/,'review automation stays disabled until owner approval');
assert.match(leadCapture,/TURNSTILE_SECRET_KEY/,'public lead capture requires server-side Turnstile verification');
assert.match(leadCapture,/cf-connecting-ip/,'public lead capture uses request IP for rate limiting');
assert.match(leadCapture,/whatsapp_opt_in:optIn/,'lead capture stores explicit consent rather than inferring it');
assert.match(leadCapture,/SUPABASE_SERVICE_ROLE_KEY/,'public lead insertion uses a server-only service credential');
assert.match(leadCapture,/new Set\(\['Vercel_Main','Vercel_Booking'\]\)/,'public browser capture accepts only the two verified Vercel website source values');
assert.doesNotMatch(leadCapture,/new Set\(\[[^\]]*Instagram_DM|new Set\(\[[^\]]*Local_Scraper/,'public browser capture cannot spoof Instagram or Local_Scraper integration sources');
assert.match(agent,/Instagram_DM/,'Instagram lead insertion is routed through the secret-authenticated server agent webhook');
assert.match(agent,/Local_Scraper/,'Local scraper insertion is routed through the secret-authenticated server agent webhook');
assert.doesNotMatch(connector,/SUPABASE_SERVICE_ROLE_KEY|service_role/i,'public website connector contains no service-role key');
assert.match(connector,/turnstile_token/,'public connector forwards the Turnstile verification token');
assert.match(connector,/captureBookingAfterSuccess/,'booking lead capture helper is designed for post-success use');

assert.match(compose,/n8nio\/n8n:3\.7\.5/,'local n8n stack pins the selected stable release');
assert.match(compose,/N8N_HOST: 0\.0\.0\.0/,'n8n binds inside the container as required');
assert.match(compose,/127\.0\.0\.1:/,'n8n and Evolution host ports are localhost-only');
assert.match(compose,/ollama\/ollama:/,'local Ollama model service is included');
assert.match(compose,/atendai\/evolution-api:v2\.1\.1/,'Evolution API is pinned');
assert.match(compose,/postgres:16-alpine/,'local PostgreSQL service is included');
assert.match(compose,/redis:7-alpine/,'local Redis service is included');
assert.doesNotMatch(compose,/\\\$\{/,'Docker Compose variables use valid interpolation syntax');
const serviceReleaseGate=serviceMigration.indexOf('do $release_gate
assert.match(serviceMigration,/REPLACE_WITH_VERIFIED_OWNER_BACKUP_SHA256/,'service migration is stopped until backup checksum is supplied');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
const serviceRollbackGate=serviceRollback.indexOf('do $release_gate
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceTempDdl=serviceMigration.indexOf('create temporary table');
assert.ok(serviceReleaseGate>=0&&serviceReleaseGate<serviceTempDdl,'service migration release gate runs before temporary DDL');
assert.match(serviceMigration,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service migration requires the verified backup checksum');
assert.match(serviceMigration,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service migration requires isolated staging evidence');
assert.match(serviceMigration,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service migration requires a verified restore rehearsal');
assert.match(serviceMigration,/app\.pac_owner_approved_service_catalogue/,'service migration requires explicit Owner catalogue approval');
assert.match(serviceMigration,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service migration requires a verified backup');
assert.match(serviceMigration,/REPLACE_WITH_VERIFIED_OWNER_BACKUP_SHA256/,'service migration is stopped until backup checksum is supplied');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceRollbackTempDdl=serviceRollback.indexOf('create temporary table');
assert.ok(serviceRollbackGate>=0&&serviceRollbackGate<serviceRollbackTempDdl,'service rollback gate runs before temporary DDL');
assert.match(serviceRollback,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service rollback requires the verified backup checksum');
assert.match(serviceRollback,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service rollback requires isolated staging evidence');
assert.match(serviceRollback,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service rollback requires a verified restore rehearsal');
assert.match(serviceRollback,/app\.pac_owner_approved_service_catalogue_rollback/,'service rollback requires separate explicit Owner approval');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceTempDdl=serviceMigration.indexOf('create temporary table');
assert.ok(serviceReleaseGate>=0&&serviceReleaseGate<serviceTempDdl,'service migration release gate runs before temporary DDL');
assert.match(serviceMigration,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service migration requires the verified backup checksum');
assert.match(serviceMigration,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service migration requires isolated staging evidence');
assert.match(serviceMigration,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service migration requires a verified restore rehearsal');
assert.match(serviceMigration,/app\.pac_owner_approved_service_catalogue/,'service migration requires explicit Owner catalogue approval');
assert.match(serviceMigration,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service migration requires a verified backup');
assert.match(serviceMigration,/REPLACE_WITH_VERIFIED_OWNER_BACKUP_SHA256/,'service migration is stopped until backup checksum is supplied');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
)>=0&&aiMigration.indexOf('do $release_gate
assert.match(sql,/marketing_leads/,'AI Marketing SQL creates the requested lead table');
assert.match(sql,/agent_activity_logs/,'AI Marketing SQL creates the requested agent activity table');
assert.match(sql,/WHATSAPP_OPT_OUT/,'AI Marketing audit schema records explicit WhatsApp opt-outs');
assert.match(sql,/whatsapp_opt_in boolean not null default false/,'AI lead table defaults WhatsApp marketing consent to false');
assert.match(sql,/workspace_id uuid not null/,'AI Marketing tables are isolated by workspace');
assert.match(sql,/enable row level security/i,'AI Marketing tables enable RLS');
assert.match(sql,/alter publication supabase_realtime add table public\.marketing_leads/,'marketing leads are configured for Realtime');
assert.match(sql,/alter publication supabase_realtime add table public\.agent_activity_logs/,'agent activity is configured for Realtime');
assert.match(sql,/revoke all on table public\.marketing_leads from anon/,'anonymous table access is explicitly revoked');
assert.match(sql,/revoke all on table public\.agent_activity_logs from anon/,'anonymous activity-log access is explicitly revoked');
assert.match(security,/Exact database-access conflict/,'security conflict is documented');
assert.match(security,/Request Review/,'Google Review/Request Review overlap is documented');

assert.match(agent,/x-pac-agent-secret/,'agent webhook requires its own shared secret');
assert.match(agent,/SUPABASE_SERVICE_ROLE_KEY/,'service role is read only inside the server-side webhook');
assert.match(agent,/list_due_followups/,'agent webhook can return due follow-ups');
assert.match(agent,/list_completed_bookings/,'agent webhook reads real completed booking records');
assert.match(agent,/whatsapp_opt_in',true/,'due follow-ups require explicit recorded WhatsApp opt-in');
assert.match(agent,/op==='opt_out_whatsapp'/,'agent webhook exposes a secret-authenticated opt-out operation');
assert.match(agent,/whatsapp_opt_in:false[\s\S]*?whatsapp_opt_out_at:now[\s\S]*?next_followup_at:null/,'opt-out clears consent and pending follow-up dates');
assert.match(agent,/WHATSAPP_OPT_OUT/,'opt-out is written to the activity audit log');
assert.match(agent,/review_automation_approved:false/,'review automation stays disabled until owner approval');
assert.match(leadCapture,/TURNSTILE_SECRET_KEY/,'public lead capture requires server-side Turnstile verification');
assert.match(leadCapture,/cf-connecting-ip/,'public lead capture uses request IP for rate limiting');
assert.match(leadCapture,/whatsapp_opt_in:optIn/,'lead capture stores explicit consent rather than inferring it');
assert.match(leadCapture,/SUPABASE_SERVICE_ROLE_KEY/,'public lead insertion uses a server-only service credential');
assert.match(leadCapture,/new Set\(\['Vercel_Main','Vercel_Booking'\]\)/,'public browser capture accepts only the two verified Vercel website source values');
assert.doesNotMatch(leadCapture,/new Set\(\[[^\]]*Instagram_DM|new Set\(\[[^\]]*Local_Scraper/,'public browser capture cannot spoof Instagram or Local_Scraper integration sources');
assert.match(agent,/Instagram_DM/,'Instagram lead insertion is routed through the secret-authenticated server agent webhook');
assert.match(agent,/Local_Scraper/,'Local scraper insertion is routed through the secret-authenticated server agent webhook');
assert.doesNotMatch(connector,/SUPABASE_SERVICE_ROLE_KEY|service_role/i,'public website connector contains no service-role key');
assert.match(connector,/turnstile_token/,'public connector forwards the Turnstile verification token');
assert.match(connector,/captureBookingAfterSuccess/,'booking lead capture helper is designed for post-success use');

assert.match(compose,/n8nio\/n8n:3\.7\.5/,'local n8n stack pins the selected stable release');
assert.match(compose,/N8N_HOST: 0\.0\.0\.0/,'n8n binds inside the container as required');
assert.match(compose,/127\.0\.0\.1:/,'n8n and Evolution host ports are localhost-only');
assert.match(compose,/ollama\/ollama:/,'local Ollama model service is included');
assert.match(compose,/atendai\/evolution-api:v2\.1\.1/,'Evolution API is pinned');
assert.match(compose,/postgres:16-alpine/,'local PostgreSQL service is included');
assert.match(compose,/redis:7-alpine/,'local Redis service is included');
assert.doesNotMatch(compose,/\\\$\{/,'Docker Compose variables use valid interpolation syntax');
const serviceReleaseGate=serviceMigration.indexOf('do $release_gate
assert.match(serviceMigration,/REPLACE_WITH_VERIFIED_OWNER_BACKUP_SHA256/,'service migration is stopped until backup checksum is supplied');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
const serviceRollbackGate=serviceRollback.indexOf('do $release_gate
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceTempDdl=serviceMigration.indexOf('create temporary table');
assert.ok(serviceReleaseGate>=0&&serviceReleaseGate<serviceTempDdl,'service migration release gate runs before temporary DDL');
assert.match(serviceMigration,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service migration requires the verified backup checksum');
assert.match(serviceMigration,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service migration requires isolated staging evidence');
assert.match(serviceMigration,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service migration requires a verified restore rehearsal');
assert.match(serviceMigration,/app\.pac_owner_approved_service_catalogue/,'service migration requires explicit Owner catalogue approval');
assert.match(serviceMigration,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service migration requires a verified backup');
assert.match(serviceMigration,/REPLACE_WITH_VERIFIED_OWNER_BACKUP_SHA256/,'service migration is stopped until backup checksum is supplied');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceRollbackTempDdl=serviceRollback.indexOf('create temporary table');
assert.ok(serviceRollbackGate>=0&&serviceRollbackGate<serviceRollbackTempDdl,'service rollback gate runs before temporary DDL');
assert.match(serviceRollback,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service rollback requires the verified backup checksum');
assert.match(serviceRollback,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service rollback requires isolated staging evidence');
assert.match(serviceRollback,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service rollback requires a verified restore rehearsal');
assert.match(serviceRollback,/app\.pac_owner_approved_service_catalogue_rollback/,'service rollback requires separate explicit Owner approval');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceTempDdl=serviceMigration.indexOf('create temporary table');
assert.ok(serviceReleaseGate>=0&&serviceReleaseGate<serviceTempDdl,'service migration release gate runs before temporary DDL');
assert.match(serviceMigration,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service migration requires the verified backup checksum');
assert.match(serviceMigration,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service migration requires isolated staging evidence');
assert.match(serviceMigration,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service migration requires a verified restore rehearsal');
assert.match(serviceMigration,/app\.pac_owner_approved_service_catalogue/,'service migration requires explicit Owner catalogue approval');
assert.match(serviceMigration,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service migration requires a verified backup');
assert.match(serviceMigration,/REPLACE_WITH_VERIFIED_OWNER_BACKUP_SHA256/,'service migration is stopped until backup checksum is supplied');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
)<aiMigration.indexOf('create table if not exists public.marketing_leads'),'AI CRM migration release gate executes before the first table DDL');
assert.match(aiMigration,/app\.pac_verified_backup_sha256/,'AI CRM migration requires verified backup evidence');
assert.match(aiMigration,/app\.pac_staging_validation_sha256/,'AI CRM migration requires isolated staging evidence');
assert.match(aiMigration,/app\.pac_backup_restore_verified/,'AI CRM migration requires successful restore rehearsal');
assert.match(aiMigration,/app\.pac_owner_approved_secure_lead_model/,'AI CRM migration requires Owner approval of the least-privilege access model');
assert.match(aiMigration,/WHATSAPP_OPT_OUT/,'AI CRM schema supports opt-out audit events');
assert.match(sql,/do \\$release_gate\\$/,'AI Marketing SQL uses a fail-closed release gate');
assert.match(sql,/app\\.pac_verified_backup_sha256/,'AI Marketing SQL requires verified backup evidence');
assert.match(sql,/app\\.pac_staging_validation_sha256/,'AI Marketing SQL requires isolated staging evidence');
assert.match(sql,/app\\.pac_backup_restore_verified/,'AI Marketing SQL requires verified restore rehearsal');
assert.match(sql,/app\\.pac_owner_approved_secure_lead_model/,'AI Marketing SQL requires explicit Owner approval of the security model');
assert.match(sql,/washdesk_owner_opt_out_whatsapp/,'AI Marketing SQL includes the Owner-only WhatsApp opt-out RPC');
assert.match(sql,/washdesk_owner_update_crm_lead_status/,'AI Marketing SQL includes the atomic Owner lead-status and activity RPC');
assert.match(sql,/marketing_leads/,'AI Marketing SQL creates the requested lead table');
assert.match(sql,/agent_activity_logs/,'AI Marketing SQL creates the requested agent activity table');
assert.match(sql,/WHATSAPP_OPT_OUT/,'AI Marketing audit schema records explicit WhatsApp opt-outs');
assert.match(sql,/whatsapp_opt_in boolean not null default false/,'AI lead table defaults WhatsApp marketing consent to false');
assert.match(sql,/workspace_id uuid not null/,'AI Marketing tables are isolated by workspace');
assert.match(sql,/enable row level security/i,'AI Marketing tables enable RLS');
assert.match(sql,/alter publication supabase_realtime add table public\.marketing_leads/,'marketing leads are configured for Realtime');
assert.match(sql,/alter publication supabase_realtime add table public\.agent_activity_logs/,'agent activity is configured for Realtime');
assert.match(sql,/revoke all on table public\.marketing_leads from anon/,'anonymous table access is explicitly revoked');
assert.match(sql,/revoke all on table public\.agent_activity_logs from anon/,'anonymous activity-log access is explicitly revoked');
assert.match(security,/Exact database-access conflict/,'security conflict is documented');
assert.match(security,/Request Review/,'Google Review/Request Review overlap is documented');

assert.match(agent,/x-pac-agent-secret/,'agent webhook requires its own shared secret');
assert.match(agent,/SUPABASE_SERVICE_ROLE_KEY/,'service role is read only inside the server-side webhook');
assert.match(agent,/list_due_followups/,'agent webhook can return due follow-ups');
assert.match(agent,/list_completed_bookings/,'agent webhook reads real completed booking records');
assert.match(agent,/whatsapp_opt_in',true/,'due follow-ups require explicit recorded WhatsApp opt-in');
assert.match(agent,/op==='opt_out_whatsapp'/,'agent webhook exposes a secret-authenticated opt-out operation');
assert.match(agent,/whatsapp_opt_in:false[\s\S]*?whatsapp_opt_out_at:now[\s\S]*?next_followup_at:null/,'opt-out clears consent and pending follow-up dates');
assert.match(agent,/WHATSAPP_OPT_OUT/,'opt-out is written to the activity audit log');
assert.match(agent,/review_automation_approved:false/,'review automation stays disabled until owner approval');
assert.match(leadCapture,/TURNSTILE_SECRET_KEY/,'public lead capture requires server-side Turnstile verification');
assert.match(leadCapture,/cf-connecting-ip/,'public lead capture uses request IP for rate limiting');
assert.match(leadCapture,/whatsapp_opt_in:optIn/,'lead capture stores explicit consent rather than inferring it');
assert.match(leadCapture,/SUPABASE_SERVICE_ROLE_KEY/,'public lead insertion uses a server-only service credential');
assert.match(leadCapture,/new Set\(\['Vercel_Main','Vercel_Booking'\]\)/,'public browser capture accepts only the two verified Vercel website source values');
assert.doesNotMatch(leadCapture,/new Set\(\[[^\]]*Instagram_DM|new Set\(\[[^\]]*Local_Scraper/,'public browser capture cannot spoof Instagram or Local_Scraper integration sources');
assert.match(agent,/Instagram_DM/,'Instagram lead insertion is routed through the secret-authenticated server agent webhook');
assert.match(agent,/Local_Scraper/,'Local scraper insertion is routed through the secret-authenticated server agent webhook');
assert.doesNotMatch(connector,/SUPABASE_SERVICE_ROLE_KEY|service_role/i,'public website connector contains no service-role key');
assert.match(connector,/turnstile_token/,'public connector forwards the Turnstile verification token');
assert.match(connector,/captureBookingAfterSuccess/,'booking lead capture helper is designed for post-success use');

assert.match(compose,/n8nio\/n8n:3\.7\.5/,'local n8n stack pins the selected stable release');
assert.match(compose,/N8N_HOST: 0\.0\.0\.0/,'n8n binds inside the container as required');
assert.match(compose,/127\.0\.0\.1:/,'n8n and Evolution host ports are localhost-only');
assert.match(compose,/ollama\/ollama:/,'local Ollama model service is included');
assert.match(compose,/atendai\/evolution-api:v2\.1\.1/,'Evolution API is pinned');
assert.match(compose,/postgres:16-alpine/,'local PostgreSQL service is included');
assert.match(compose,/redis:7-alpine/,'local Redis service is included');
assert.doesNotMatch(compose,/\\\$\{/,'Docker Compose variables use valid interpolation syntax');
const serviceReleaseGate=serviceMigration.indexOf('do $release_gate
assert.match(serviceMigration,/REPLACE_WITH_VERIFIED_OWNER_BACKUP_SHA256/,'service migration is stopped until backup checksum is supplied');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
const serviceRollbackGate=serviceRollback.indexOf('do $release_gate
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceTempDdl=serviceMigration.indexOf('create temporary table');
assert.ok(serviceReleaseGate>=0&&serviceReleaseGate<serviceTempDdl,'service migration release gate runs before temporary DDL');
assert.match(serviceMigration,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service migration requires the verified backup checksum');
assert.match(serviceMigration,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service migration requires isolated staging evidence');
assert.match(serviceMigration,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service migration requires a verified restore rehearsal');
assert.match(serviceMigration,/app\.pac_owner_approved_service_catalogue/,'service migration requires explicit Owner catalogue approval');
assert.match(serviceMigration,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service migration requires a verified backup');
assert.match(serviceMigration,/REPLACE_WITH_VERIFIED_OWNER_BACKUP_SHA256/,'service migration is stopped until backup checksum is supplied');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceRollbackTempDdl=serviceRollback.indexOf('create temporary table');
assert.ok(serviceRollbackGate>=0&&serviceRollbackGate<serviceRollbackTempDdl,'service rollback gate runs before temporary DDL');
assert.match(serviceRollback,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service rollback requires the verified backup checksum');
assert.match(serviceRollback,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service rollback requires isolated staging evidence');
assert.match(serviceRollback,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service rollback requires a verified restore rehearsal');
assert.match(serviceRollback,/app\.pac_owner_approved_service_catalogue_rollback/,'service rollback requires separate explicit Owner approval');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
);
const serviceTempDdl=serviceMigration.indexOf('create temporary table');
assert.ok(serviceReleaseGate>=0&&serviceReleaseGate<serviceTempDdl,'service migration release gate runs before temporary DDL');
assert.match(serviceMigration,/current_setting\('app\.pac_verified_backup_sha256', true\)/,'service migration requires the verified backup checksum');
assert.match(serviceMigration,/current_setting\('app\.pac_staging_validation_sha256', true\)/,'service migration requires isolated staging evidence');
assert.match(serviceMigration,/current_setting\('app\.pac_backup_restore_verified', true\)/,'service migration requires a verified restore rehearsal');
assert.match(serviceMigration,/app\.pac_owner_approved_service_catalogue/,'service migration requires explicit Owner catalogue approval');
assert.match(serviceMigration,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service migration requires a verified backup');
assert.match(serviceMigration,/REPLACE_WITH_VERIFIED_OWNER_BACKUP_SHA256/,'service migration is stopped until backup checksum is supplied');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Vehicle Products & Services/,'service migration adds Additional Vehicle Products & Services');
assert.match(serviceMigration,/Floor Mat Supply – Tray Type/,'service migration uses the exact approved en-dash floor mat display name');
assert.match(serviceMigration,/v_map_count <> 25/,'service migration maps all 25 existing stable service IDs');
assert.match(serviceMigration,/v_superbike <> 1/,'service migration verifies exactly one inactive quote-required Superbike item');
assert.match(serviceRollback,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service rollback requires a verified backup');
assert.match(serviceRollback,/v_count <> 25/,'service rollback verifies all 25 mapped IDs');

for (const file of [
  '../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json',
  '../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json',
  '../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'
]) {
  const workflowData=JSON.parse(await read(file));
  assert.equal(workflowData.active,false,file+' remains inactive by default');
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  if(file.endsWith('1_whatsapp_ai_sales_agent.json')){
    const normalizer=workflowData.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
    assert.ok(normalizer,'WhatsApp workflow has a lead/inbound normalizer');
    assert.match(normalizer.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message cannot establish marketing opt-in');
  }
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='WhatsApp Opt-Out Request?'),'inbound STOP command is detected before lead processing');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Record WhatsApp Opt-Out'),'workflow records an opt-out through the authenticated agent endpoint');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Opt-Out Recorded - Do Not Reply'),'opt-out path ends without replying or sending a campaign');
const stopNode=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(stopNode.parameters.jsCode,/const optOut= inbound&&\/\^\(stop\|unsubscribe\|remove me\|do not message\|dont message\|opt out\|opt-out\|optout\)\$\/i/,'clear STOP/UNSUBSCRIBE commands are only recognized on inbound WhatsApp events');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recheck WhatsApp Consent Before Send'),'sales workflow rechecks consent after its wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Send?'),'sales workflow has a final consent gate immediately before send');
assert.equal(salesWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck WhatsApp Consent Before Send','sales workflow rechecks after waiting');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[0][0].node,'Send WhatsApp Message (Opt-In Only)','sales send is only on the current-consent branch');
assert.equal(salesWorkflow.connections['Consent Still Active Immediately Before Send?'].main[1][0].node,'Consent Revoked During Wait - Do Not Send','revoked consent ends in a no-send branch');
const stopGate=salesWorkflow.connections['WhatsApp Opt-Out Request?'].main;
assert.equal(stopGate[0][0].node,'Record WhatsApp Opt-Out','positive opt-out branch records opt-out');
assert.equal(stopGate[1][0].node,'Find Existing Lead','non-opt-out event continues to existing lead lookup');
const salesNormalize=salesWorkflow.nodes.find(n=>n.name==='Normalize Lead or WhatsApp Event');
assert.match(salesNormalize.parameters.jsCode,/const explicitOptIn=!inbound&&/,'an inbound WhatsApp message never grants promotional opt-in');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Recheck Follow-up Consent Before Send'),'daily follow-up rechecks consent after its wait');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Consent Still Active Immediately Before Follow-up?'),'daily follow-up has a final consent gate immediately before send');
assert.equal(dailyWorkflow.connections['Wait 30-90 Seconds'].main[0][0].node,'Recheck Follow-up Consent Before Send','daily follow-up rechecks consent after waiting');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node,'Send Approved Follow-up','daily send is only on the current-consent branch');
assert.equal(dailyWorkflow.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node,'Consent Revoked During Wait - Skip Follow-up','revoked consent ends in a no-send branch');
const dailySend=dailyWorkflow.nodes.find(n=>n.name==='Send Approved Follow-up');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.message/,'daily follow-up retains the drafted message after the consent lookup replaces the current item');
assert.match(dailySend.parameters.body,/\$node\[\"Parse Follow-up and Delay\"\]\.json\.phone/,'daily follow-up retains the original phone after the consent lookup');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sum\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\)/,'voided receipt values are excluded from invoice paid totals');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/type:'payment-received'/,'new payment receipts are captured in the audit history');
assert.match(app,/receivedBy,payerSource,remarks,status:'posted'/,'payment records include receiver, payer/source, remarks and status');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
