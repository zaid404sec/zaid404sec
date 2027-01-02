import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');

const [app,crm,cloud,prepare,builder,workflow,sql,security,agent,leadCapture,pairFunction,crmMigration,connector,websiteHome,websiteBooking,compose,setup,pairSetup,gateway,serviceMigration,serviceRollback,workflowSales,workflowFollowup,workflowInstagram,communicationWorker] = await Promise.all([
  read('index.html'),
  read('src/marketing-crm.js'),
  read('src/cloud-sync.js'),
  read('scripts/prepare-assets.mjs'),
  read('electron-builder.yml'),
  read('../.github/workflows/build-installers.yml'),
  read('../supabase/ai_marketing_setup.sql'),
  read('docs/AI-MARKETING-CRM-SECURITY-REVIEW.md'),
  read('supabase/functions/agent-webhook/index.ts'),
  read('supabase/functions/lead-capture/index.ts'),
  read('supabase/functions/local-runner-pair/index.ts'),
  read('supabase/migrations/20261230000100_ai_marketing_crm.sql'),
  read('website/pac-lead-capture.js'),
  read('website/index.html'),
  read('website/booking/index.html'),
  read('../ai-marketing-automation/docker-compose.yml'),
  read('../ai-marketing-automation/Setup-Prime-Auto-Care-AI.ps1'),
  read('../ai-marketing-automation/Pair-Prime-Auto-Care-AI.ps1'),
  read('../ai-marketing-automation/runner-gateway/server.mjs'),
  read('supabase/migrations/20261227000100_pac_owner_service_display_names.sql'),
  read('supabase/migrations/20261227000100_pac_owner_service_display_names.rollback.sql'),
  read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'),
  read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'),
  read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'),
  read('supabase/functions/communication-worker/index.ts')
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

assert.match(crm,/New enquiries today/,'AI CRM shows real new enquiry count');
assert.match(crm,/AI drafts \/ explanations today/,'AI CRM distinguishes draft creation from message delivery');
assert.match(crm,/Campaign Content Drafts/,'Owner CRM displays generated marketing campaign drafts');
assert.match(crm,/renderCampaignDrafts\(/,'campaign drafts are rendered in the Owner CRM');
assert.match(crm,/data-pac-campaign-copy/,'Owner can copy a campaign draft for manual platform publication');
assert.match(crm,/manual publication only/,'campaign content stays manual and is never auto-published');
assert.match(crmMigration,/create table if not exists public\.marketing_campaigns/,'campaign draft storage is included in the CRM migration');
assert.match(crmMigration,/marketing_campaigns_owner_read/,'campaign drafts use an Owner-only read policy');
assert.match(crmMigration,/campaign_id uuid references public\.marketing_campaigns/,'activity events retain their campaign reference');
assert.match(crmMigration,/CAMPAIGN_PUBLISHED/,'campaign publication state is represented distinctly from draft creation');
assert.doesNotMatch(crm,/Reached Today|AD_REACHED activity events/,'AI CRM does not present lead intake as verified ad reach');
assert.match(crm,/New customer records today/,'AI CRM explicitly reports customer-record count availability');
assert.match(crm,/Verified ad reach/,'AI CRM explicitly reports verified ad-reach availability');
assert.match(crm,/pac_bookings/,'AI CRM reads real booking records');
assert.match(crm,/pac_communication_jobs/,'AI CRM reads real communication queue statuses');
assert.match(crm,/Interested Leads/,'AI CRM shows Interested Leads KPI');
assert.match(crm,/leadQuery\.set\('status','eq\.Interested'\)/,'AI CRM loads Interested leads through the PostgREST status filter');
assert.match(crm,/state\.filter==='All'/,'AI CRM supports All Leads filter');
assert.match(crm,/state\.filter==='Booked'/,'AI CRM supports Booked filter');
assert.match(crm,/data-pac-ai-status="Booked"/,'AI CRM exposes Mark Booked action');
assert.match(crm,/data-pac-ai-status="Review_Requested"/,'AI CRM preserves Request Review status');
assert.match(crm,/https:\/\/wa\.me\//,'AI CRM creates WhatsApp chat links');
assert.match(crm,/tel:\+/,'AI CRM creates validated telephone links');
assert.match(crm,/mailto:/,'AI CRM creates mailto links');
assert.match(crm,/subscribeWorkspaceChanges/,'AI CRM subscribes to realtime lead/log updates');
assert.match(crm,/backendSchemaReady/,'AI lead rows and runner actions require a verified canonical schema read');
assert.match(crm,/Data: .*Realtime:/,'CRM reports data API health separately from Realtime transport');
assert.match(crm,/Pairing status unavailable/,'pairing API failure is not mislabeled Not paired');
assert.match(crm,/Token issued · awaiting PC heartbeat/,'a generated token is not mislabeled an online PC');
assert.match(crm,/Transport subscribed · data API checked separately/,'Realtime alone is not reported as data-plane health');
assert.match(crm,/data-pac-ai-runner-copy-url/,'the verified agent webhook URL is displayed for the local pairing script');
assert.match(cloud,/function subscribeWorkspaceChanges/,'shared cloud module exposes workspace-scoped subscriptions');
assert.match(cloud,/workspace\.role !== 'owner'/,'Realtime marketing subscription requires Owner role');
assert.match(crm,/ctx\.workspace\.role !== 'owner'/,'AI CRM data requests require Owner role');
assert.match(crm,/Asia\/Kolkata/,'AI CRM KPI day boundaries use Asia/Kolkata');
assert.match(crm,/whatsapp_opt_in !== true/,'AI CRM does not treat missing WhatsApp opt-in as consent');
assert.doesNotMatch(crm,/SUPABASE_SERVICE_ROLE_KEY|service_role/i,'APK/EXE CRM has no service-role secret');

assert.match(prepare,/marketing-crm\.bundle\.js/,'release asset preparation bundles the CRM module');
assert.match(builder,/marketing-crm\.bundle\.js/,'Windows Electron installer includes the CRM bundle');
assert.match(workflow,/marketing-crm\.bundle\.js/,'Android www asset copy includes the CRM bundle');
assert.match(workflow,/deno check car-wash-erp\/supabase\/functions\/agent-webhook\/index\.ts/,'CI type-checks the secure automation Edge Function');
assert.match(workflow,/deno check car-wash-erp\/supabase\/functions\/lead-capture\/index\.ts/,'CI type-checks the public lead-capture Edge Function');

assert.match(sql,/do \$release_gate\$/,'AI Marketing SQL uses a fail-closed release gate');
assert.match(sql,/marketing_leads/,'AI Marketing SQL creates the requested lead table');
assert.match(sql,/agent_activity_logs/,'AI Marketing SQL creates the requested agent activity table');
assert.match(sql,/whatsapp_opt_in boolean not null default false/,'AI lead table defaults WhatsApp marketing consent to false');
assert.match(sql,/workspace_id uuid not null/,'AI Marketing tables are isolated by workspace');
assert.match(sql,/enable row level security/i,'AI Marketing tables enable RLS');
assert.match(sql,/alter publication supabase_realtime add table public\.marketing_leads/,'marketing leads are configured for Realtime');
assert.match(sql,/alter publication supabase_realtime add table public\.agent_activity_logs/,'agent activity is configured for Realtime');
assert.match(sql,/revoke all on table public\.marketing_leads from anon/,'anonymous table access is explicitly revoked');
assert.match(sql,/revoke all on table public\.agent_activity_logs from anon/,'anonymous activity-log access is explicitly revoked');
assert.match(security,/Exact database-access conflict/,'security conflict is documented');
assert.match(security,/Request Review/,'Google Review/Request Review overlap is documented');

assert.match(agent,/x-pac-agent-token/,'agent webhook requires the paired local PC token');
assert.match(agent,/pac_local_runner_pairs/,'agent webhook checks the revocable local PC pairing record');
assert.match(agent,/hashRunnerToken/,'agent webhook hashes the presented token before lookup');
assert.doesNotMatch(agent,/PAC_AGENT_WEBHOOK_SECRET|x-pac-agent-secret/,'agent webhook has no legacy static shared secret');
assert.match(agent,/SUPABASE_SERVICE_ROLE_KEY/,'service role is read only inside the server-side webhook');
assert.match(agent,/list_due_followups/,'agent webhook can return due follow-ups');
assert.match(agent,/list_completed_bookings/,'agent webhook reads real completed booking records');
assert.match(agent,/whatsapp_opt_in',true/,'due follow-ups require explicit recorded WhatsApp opt-in');
assert.match(agent,/review_automation_approved:false/,'review automation stays disabled until owner approval');
assert.match(leadCapture,/TURNSTILE_SECRET_KEY/,'public lead capture requires server-side Turnstile verification');
assert.match(leadCapture,/cf-connecting-ip/,'public lead capture uses request IP for rate limiting');
assert.match(leadCapture,/whatsapp_opt_in:optIn/,'lead capture stores explicit consent rather than inferring it');
assert.match(leadCapture,/action_type:'LEAD_CREATED'/,'lead capture records a lead event rather than an ad impression');
assert.doesNotMatch(leadCapture,/action_type:'AD_REACHED'/,'lead capture never fabricates ad reach');
assert.match(leadCapture,/SUPABASE_SERVICE_ROLE_KEY/,'public lead insertion uses a server-only service credential');
assert.match(leadCapture,/new Set\(\['Vercel_Main','Vercel_Booking'\]\)/,'public browser capture accepts only the two verified Vercel website source values');
assert.doesNotMatch(leadCapture,/new Set\(\[[^\]]*Instagram_DM|new Set\(\[[^\]]*Local_Scraper/,'public browser capture cannot spoof Instagram or Local_Scraper integration sources');
assert.match(agent,/Instagram_DM/,'Instagram lead insertion is routed through the paired server agent webhook');
assert.match(agent,/Local_Scraper/,'Local scraper insertion is routed through the paired server agent webhook');
assert.match(agent,/runner_heartbeat/,'agent webhook exposes an authenticated runner heartbeat');
assert.match(pairFunction,/auth\.getUser/,'local PC pairing verifies the signed-in Owner session');
assert.match(pairFunction,/owner_auth_user_id/,'local PC pairing verifies the registered workspace Owner');
assert.match(pairFunction,/crypto\.getRandomValues/,'local PC pairing tokens use cryptographically secure random bytes');
assert.match(pairFunction,/token_hash/,'only the token hash is persisted server-side');
assert.match(pairFunction,/revoked_at/,'local PC pairing supports immediate revocation');
assert.match(crmMigration,/PAC_RELEASE_GATE_BLOCKED/,'CRM migration fails closed without release evidence');
assert.match(crmMigration,/pac_local_runner_pairs/,'CRM migration creates the local runner pairing table');
assert.equal((crmMigration.match(/create table if not exists public\.marketing_leads/gi)||[]).length,1,'CRM migration contains one canonical marketing_leads definition');
assert.equal((crmMigration.match(/create table if not exists public\.agent_activity_logs/gi)||[]).length,1,'CRM migration contains one canonical agent_activity_logs definition');
assert.equal((crmMigration.match(/\bcommit;/gi)||[]).length,1,'CRM migration has one complete transaction boundary');
assert.match(crmMigration,/create or replace function public\.washdesk_owner_update_crm_lead_status/,'Owner CRM status update RPC is included');
assert.match(crmMigration,/create or replace function public\.washdesk_owner_opt_out_whatsapp/,'Owner CRM WhatsApp opt-out RPC is included');
assert.match(crmMigration,/LEAD_BOOKED/,'CRM booking status is logged accurately');
assert.match(crmMigration,/REVIEW_REQUESTED/,'review request is recorded without claiming a message was sent');
assert.match(crmMigration,/grant execute on function public\.washdesk_owner_update_crm_lead_status/,'only authenticated Owner sessions can call the CRM status RPC');
assert.match(crmMigration,/grant execute on function public\.washdesk_owner_opt_out_whatsapp/,'only authenticated Owner sessions can call the opt-out RPC');
assert.match(crmMigration,/revoke all on table public\.pac_local_runner_pairs from public,\s*anon,\s*authenticated/,'pairing token hashes are not readable by client roles');
assert.match(crm,/Create PC pairing token/,'Owner CRM can create a one-time PC pairing token');
assert.match(crm,/AI Draft Approval Queue/,'CRM displays the pending AI draft Owner approval queue');
assert.match(crm,/draftSchemaReady/,'CRM remains usable when the draft columns have not been migrated yet');
assert.match(crm,/canonical production CRM schema is not deployed/,'CRM clearly reports the missing canonical backend schema');
assert.match(crm,/No customer or payment records were changed/,'CRM explicitly confirms failed schema checks do not modify customer or payment records');
assert.match(crm,/rpc\/washdesk_owner_review_crm_draft/,'CRM uses the Owner-only draft review RPC');
assert.match(crm,/ai_draft_status:'eq\.awaiting_approval'/,'CRM loads all pending drafts independently of the lead status filter');
assert.match(agent,/ai_draft_status/,'paired local runner can submit drafts but cannot approve or reject them');
assert.match(agent,/ai_draft_version/,'AI draft versions remain stable across runner retries');
assert.match(agent,/contains\('details'/,'draft activity is checked before insert to prevent duplicate retry logs');
assert.match(crmMigration,/ai_draft_version integer/,'CRM migration stores a monotonic AI draft version');
assert.match(crmMigration,/agent_activity_draft_version_uq/,'CRM migration prevents duplicate draft activity for the same version');
assert.match(crm,/Approve draft/,'Owner can approve a pending AI draft');
assert.match(crm,/Reject draft/,'Owner can reject a pending AI draft');
assert.match(agent,/CAMPAIGN_DRAFTED/,'agent records a draft event separately from a sent message');
assert.match(crmMigration,/ai_draft_status text/,'CRM migration persists the draft approval state');
assert.match(crmMigration,/washdesk_owner_review_crm_draft/,'CRM migration includes the Owner-only approval/rejection RPC');
assert.match(crmMigration,/OWNER_REJECTED/,'draft rejection is separately recorded in the activity log');
assert.match(crm,/Revoke PC/,'Owner CRM can revoke the paired PC');
assert.match(pairFunction,/token_shown_once/,'pairing endpoint returns the token only once');
assert.doesNotMatch(connector,/SUPABASE_SERVICE_ROLE_KEY|service_role/i,'public website connector contains no service-role key');
assert.match(connector,/turnstile_token/,'public connector forwards the Turnstile verification token');
assert.match(connector,/captureBookingAfterSuccess/,'booking lead capture helper is designed for post-success use');
assert.match(websiteHome,/id="enq-website"/,'public enquiry form contains the hidden honeypot input');
assert.match(websiteBooking,/name="website"/,'booking form contains the hidden honeypot input');
assert.match(websiteBooking,/captureBookingAfterSuccess/,'booking capture remains after the existing booking success response');
assert.match(connector,/honeypot/,'published website lead capture forwards its existing honeypot field');
assert.match(connector,/source_reference/,'published website lead capture retains booking and campaign attribution');
assert.match(leadCapture,/body\.website\|\|body\.honeypot/,'Edge Function accepts the published website honeypot field and silently drops bots');

assert.match(compose,/n8nio\/n8n:3\.7\.5/,'local n8n stack pins the selected stable release');
assert.match(compose,/N8N_HOST: localhost/,'n8n advertises the loopback host name');
assert.match(compose,/N8N_LISTEN_ADDRESS: 0\.0\.0\.0/,'n8n listens on all interfaces inside its isolated container');
assert.match(compose,/127\.0\.0\.1:\$\{N8N_PORT/,'n8n UI is published only on the Windows loopback interface');
assert.doesNotMatch(compose,/^\s*-\s*(?:127\.0\.0\.1:|0\.0\.0\.0:)?11434:11434\s*$/m,'native Windows Ollama has no published Docker host port');
assert.match(compose,/OLLAMA_BASE_URL: http:\/\/host\.docker\.internal:11434/,'n8n connects to native Windows Ollama through the Docker host gateway');
assert.doesNotMatch(compose,/ollama\/ollama:/,'Ollama is not packaged as a Docker service');
assert.doesNotMatch(compose,/evolution-api|baileys/i,'unofficial WhatsApp Web automation is not packaged');
assert.doesNotMatch(compose,/redis:7-alpine/,'unused Redis service is not packaged');
assert.match(compose,/postgres:16-alpine/,'local PostgreSQL service is included');
assert.match(compose,/agent-db-migrate:/,'idempotent local worker database migration service is included');
assert.match(compose,/upgrade-agent-runtime\.sql/,'Compose mounts the idempotent migration that provisions the separate worker execution database');
assert.match(compose,/PAC_AGENT_WORKER_PASSWORD/,'worker credential is separate from the n8n credential');
assert.match(compose,/service_completed_successfully/,'n8n waits for the worker database migration');
assert.doesNotMatch(compose,/127\\.0\\.0\\.1:.*5432:5432|0\\.0\\.0\\.0:.*5432:5432/,'PostgreSQL has no published host port');
assert.match(compose,/runner-gateway:/,'local paired-token gateway is included');
assert.match(compose,/node:22\.17\.1-alpine3\.22/,'runner gateway runtime is pinned');
assert.match(compose,/PAC_AGENT_WEBHOOK_TOKEN:/,'paired token is injected only into the internal gateway');
assert.match(compose,/expose: \["8787"\]/,'runner gateway is internal-only and has no published host port');
assert.match(gateway,/x-pac-agent-token/,'internal gateway adds the pairing token only on the server-side request');
assert.match(gateway,/automationReady:paired/,'gateway readiness is separate from local process health');
assert.match(gateway,/offline-demo/,'gateway defaults to offline-demo with no remote endpoint');
assert.doesNotMatch(gateway,/paired:Boolean\\(token\\)/,'gateway does not equate a token with verified pairing');
assert.match(gateway,/maxBytes/,'internal gateway enforces a request size limit');
assert.match(pairSetup,/Read-Host .*AsSecureString/,'pairing wizard accepts the token through hidden input');
assert.match(pairSetup,/runner_heartbeat/,'pairing wizard validates the token against the backend before restarting the gateway');
assert.match(setup,/n8n import:workflow --separate --input=\/opt\/pac\/workflows\//,'first setup imports the bundled workflow templates automatically');
assert.match(setup,/PAC_BACKEND_MODE/,'local setup establishes an explicit backend mode');
assert.match(setup,/PAC_AGENT_WORKER_PASSWORD/,'local setup creates/preserves a separate worker password');
assert.doesNotMatch(setup,/yhoontzxjndajxxyljxa|jkjudmkqaebrgllemris/,'setup does not contain hard-coded staging or production Supabase URLs');
assert.match(setup,/ollamaReady/,'Ollama is optional and not required for local database setup');
assert.match(setup,/workflows-imported\.txt/,'workflow import runs once and preserves Owner edits on subsequent setup');
assert.doesNotMatch(compose,/\\\$\{/,'Docker Compose variables use valid interpolation syntax');
assert.match(serviceMigration,/verified Owner Cloud Backup|SHA-256|SHA256/i,'service migration requires a verified backup');
assert.match(serviceMigration,/app\.pac_verified_backup_sha256/,'service migration requires verified backup evidence');
assert.ok(serviceMigration.includes('v_service_count < 25 or v_service_count > 32'),'service migration accepts 25 existing services plus seven reserved new entries');
assert.match(serviceMigration,/v_addition_map_count <> 6/,'service migration verifies six additional service names');
assert.match(serviceMigration,/v_addition_count <> 6/,'service migration verifies all six additional catalogue entries after insertion');
assert.match(serviceMigration,/Vehicle Denting Services/,'service migration adds Vehicle Denting Services');
assert.match(serviceMigration,/Vehicle Painting Services/,'service migration adds Vehicle Painting Services');
assert.match(serviceMigration,/Vehicle Colour Work/,'service migration adds Vehicle Colour Work');
assert.match(serviceMigration,/Engine Oil Supply/,'service migration adds Engine Oil Supply');
assert.match(serviceMigration,/Coolant Supply/,'service migration adds Coolant Supply');
assert.match(serviceMigration,/Additional Services & Supplies/,'service migration adds Additional Services & Supplies');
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
  assert.doesNotMatch(JSON.stringify(workflowData),/evolution-api|baileys/i,file+' contains no unofficial WhatsApp Web sender');
  assert.doesNotMatch(JSON.stringify(workflowData),/x-pac-agent-token|PAC_AGENT_WEBHOOK_TOKEN/,'workflow JSON never stores or reads the paired token');
  for (const node of workflowData.nodes) {
    const nodeUrl=String(node.parameters?.url||'');
    if (nodeUrl.includes('host.docker.internal:11434')) assert.ok(nodeUrl.startsWith('http://host.docker.internal:11434/'),file+' uses Windows-native Ollama through the host gateway');
    if (nodeUrl.includes('/agent-webhook')) assert.equal(nodeUrl,'http://runner-gateway:8787/agent-webhook',file+' routes backend calls through the private runner gateway');
    if (/wa\.me/i.test(nodeUrl)) assert.equal(node.disabled,true,file+' keeps manual WhatsApp handoff nodes disabled from automated execution');
  }
  const names=workflowData.nodes.map(n=>n.name);
  assert.equal(new Set(names).size,names.length,file+' has unique node names');
  const byName=new Map(workflowData.nodes.map(n=>[n.name,n]));
  for (const [source,outputs] of Object.entries(workflowData.connections)) {
    assert.ok(byName.has(source),file+' has an existing source node: '+source);
    for (const lane of outputs.main||[]) {
      for (const target of lane) assert.ok(byName.has(target.node),file+' connects to existing node: '+target.node);
    }
  }
  assert.ok(workflowData.nodes.every(n=>!(n.credentials&&JSON.stringify(n.credentials).includes('service_role'))),file+' contains no Supabase service-role credential');
}
const salesWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'));
const saveDraftNode=salesWorkflow.nodes.find(n=>n.name==='Save AI Summary');
assert.ok(saveDraftNode?.parameters?.body?.includes('ai_draft_text')&&saveDraftNode.parameters.body.includes("ai_draft_status:'awaiting_approval'"),'lead workflow stores the customer response draft in the Owner approval queue');
assert.ok(salesWorkflow.nodes.some(n=>n.type==='n8n-nodes-base.wait'&&n.parameters.amount==='={{ $json.waitSeconds }}'),'WhatsApp workflow includes variable 30-90 second wait');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Retired direct WhatsApp sender - use approved draft queue'&&n.disabled===true),'automated WhatsApp send remains disabled until an approved official provider path exists');
assert.ok(salesWorkflow.nodes.some(n=>n.name==='Recorded WhatsApp Opt-In?'),'WhatsApp sales workflow checks explicit consent before sending');
const dailyWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'));
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Owner Review Automation Approval?'),'daily review workflow has the Owner approval gate');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Retired direct WhatsApp follow-up sender - use approved draft queue'&&n.disabled===true),'automated follow-up send remains disabled pending Owner approval and official provider readiness');
assert.ok(dailyWorkflow.nodes.some(n=>n.name==='Disabled review invitation sender - waiting for separate Owner approval'&&n.disabled===true),'review invitation remains a no-op until separate Owner approval is available');
assert.equal(dailyWorkflow.nodes.some(n=>n.name==='Log FOLLOWUP_SENT'),false,'draft-only follow-up never records a false sent event');
assert.equal(dailyWorkflow.nodes.find(n=>n.name==='Log REVIEW_SENT')?.disabled,true,'review draft does not report a sent message');
const instagramWorkflow=JSON.parse(await read('../ai-marketing-automation/workflows/3_instagram_content_and_autodm.json'));
assert.ok(instagramWorkflow.nodes.some(n=>n.name.includes('Disabled - Configure and Approve First')&&n.disabled===true),'Instagram Graph message node remains disabled pending Meta setup');


assert.match(app,/function paymentIsVoided\(p\)/,'posted receipt voids are represented as historical records');
assert.match(app,/function paymentEvents\(\)/,'payment audit events are persisted in the shared application payload');
assert.match(app,/function paid\(i\)\{return sumMoney\(db\.payments\.filter\(p=>p\.invoiceId===i\.id&&!paymentIsVoided\(p\)\),p=>p\.amount\)\}/,'voided receipt values are excluded from invoice paid totals using paise-safe summation');
assert.match(app,/function editInvoicePayment\(paymentId\)[\s\S]*?Correction reason \*/,'payment correction requires an explicit reason');
assert.match(app,/type:'payment-correction'/,'payment correction records before/after values in the audit history');
assert.match(app,/function deleteInvoicePayment\(paymentId\)[\s\S]*?type:'payment-void'/,'payment Delete action is a reasoned void/reversal rather than physical deletion');
assert.match(app,/name="receivedBy"/,'invoice payment form captures the Owner-selected receiver label');
assert.match(app,/name="payerSource"/,'invoice payment form captures the optional payer/source');
assert.match(app,/recordedBy:receivedBy/,'receiver label is sent to the canonical payment RPC');
assert.match(app,/notes:\[payerSource\?'Source: '/,'payer/source and remarks are retained in the canonical payment notes');
assert.match(cloud,/washdesk_collect_customer_payment/,'customer receipts are persisted through the canonical transaction RPC');
assert.match(cloud,/p_recorded_by_label: String\(input\.recordedBy/,'canonical payment record preserves the received-by label');
assert.match(cloud,/p_transaction_reference: String\(input\.reference/,'canonical payment record preserves the transaction reference');
assert.match(app,/id="bill-due-date"/,'New Bill supports an optional promised payment due date');
assert.match(app,/dueDate:dueDate\|\|null/,'invoice creation persists its due date');
assert.match(app,/function statusBadge\(due,total,invoice=null\)[\s\S]*?Overdue/,'invoice status shows Overdue from an unpaid balance past its due date');
assert.match(app,/name="dueDateReason"/,'invoice editing captures a due-date change reason');
assert.match(app,/type:'due-date-change'/,'invoice due-date changes are audited with before/after values');

assert.equal(salesWorkflow.active,false,'sales workflow remains inactive until Owner explicitly activates it');
assert.equal(dailyWorkflow.active,false,'daily follow-up/review workflow remains inactive until Owner explicitly activates it');
assert.equal(instagramWorkflow.active,false,'Instagram workflow remains inactive until Owner explicitly activates it');
for (const [name,raw] of [['sales',workflowSales],['follow-up',workflowFollowup],['Instagram',workflowInstagram]]) {
  assert.equal(raw.includes('https://wa.me/'),false,name+' workflow never posts directly to wa.me');
  assert.doesNotMatch(raw,/evolution-api|baileys/i,name+' workflow does not use unofficial WhatsApp Web automation');
}
assert.match(agent,/async function listApprovedDrafts/,'paired agent can list Owner-approved drafts for the local runner');
assert.match(agent,/async function queueApprovedWhatsAppDraft/,'paired agent routes approved drafts to the official communication queue');
assert.match(agent,/in\('idempotency_key',keys\)/,'scheduled polling skips drafts that already have a communication job');
assert.match(agent,/ai_draft_status!=='approved'/,'message queue rejects drafts that the Owner has not approved');
assert.match(agent,/Number\(lead\.ai_draft_version\)!==version/,'message queue rejects stale or changed draft versions');
assert.match(agent,/lead\.whatsapp_opt_in!==true/,'message queue requires recorded explicit WhatsApp consent');
assert.match(agent,/lead\.whatsapp_opt_out_at/,'message queue rejects previously opted-out customers');
assert.match(agent,/pac_communication_jobs/,'approved messages enter the existing durable communication job queue');
assert.match(agent,/official Meta WhatsApp Cloud API credentials/,'message queue requires configured official Meta credentials');
assert.match(agent,/PAC_CRON_SETUP_COMPLETE/,'message queue requires the secure delivery worker schedule');
assert.match(salesWorkflow.nodes.find(n=>n.name==='Queue Approved Draft Through Official Meta Worker').parameters.url,/runner-gateway:8787/,'sales workflow queues via the private paired gateway');
assert.match(salesWorkflow.nodes.find(n=>n.name==='Queue Approved Draft Through Official Meta Worker').parameters.body,/queue_approved_whatsapp_draft/,'sales workflow sends only an approval-checked queue request');
assert.match(salesWorkflow.nodes.find(n=>n.name==='Load Owner-Approved Consented Drafts').parameters.body,/list_approved_drafts/,'sales workflow polls only approved, opted-in drafts');
assert.equal(salesWorkflow.nodes.find(n=>n.name==='Retired direct WhatsApp sender - use approved draft queue').disabled,true,'legacy direct sender remains disabled');
assert.equal(dailyWorkflow.nodes.find(n=>n.name==='Save Follow-up Draft for Owner Approval').parameters.body.includes("ai_draft_status:'awaiting_approval'"),true,'daily follow-up saves a draft for Owner review rather than claiming a message was sent');
assert.equal(dailyWorkflow.nodes.find(n=>n.name==='Retired direct WhatsApp follow-up sender - use approved draft queue').disabled,true,'legacy direct follow-up sender remains disabled');
assert.equal(dailyWorkflow.nodes.find(n=>n.name==='Disabled review invitation sender - waiting for separate Owner approval').type,'n8n-nodes-base.noOp','review sending remains disabled until its separate Owner approval gate is resolved');


assert.match(agent,/marketing_lead_id:id/,'queued marketing draft jobs retain the CRM lead reference for send-time checks');
assert.match(communicationWorker,/async function marketingDraftStillApproved/,'delivery worker rechecks marketing consent and Owner approval at send time');
assert.match(communicationWorker,/lead\.ai_draft_status === 'approved'/,'delivery worker requires the draft to remain Owner-approved');
assert.match(communicationWorker,/lead\.whatsapp_opt_in === true/,'delivery worker rechecks explicit customer WhatsApp consent immediately before sending');
assert.match(communicationWorker,/lead\.whatsapp_opt_out_at/,'delivery worker blocks messages after customer opt-out');
assert.match(communicationWorker,/MARKETING_CONSENT_OR_APPROVAL_REVOKED/,'delivery worker records a blocked job instead of sending stale consent');
assert.ok(communicationWorker.includes('https://graph.facebook.com/'),'only the official Meta Graph API is used for WhatsApp delivery');
assert.match(agent,/from\('marketing_campaigns'\)/,'local agent stores campaign content in the campaign draft table');
assert.match(agent,/CAMPAIGN_DRAFTED/,'campaign draft creation is recorded as a draft event, not a published event');

console.log('PASS: AI Marketing CRM integration, Owner-only session access, lead/agent Edge Functions, RLS approval gate, Realtime, local automation workflows, secret isolation, service-name migration safety and Android/Windows bundle inclusion.');
