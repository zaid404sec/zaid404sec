import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = async (relativePath) => readFile(new URL(relativePath, import.meta.url), 'utf8');
const [
  crm,
  leadCapture,
  agent,
  aiSchema,
  aiMigration,
  serviceMigration,
  serviceRollback,
  collectionMigration,
  salesText,
  followupText,
  marketingSql,
  servicePolicy
] = await Promise.all([
  read('../src/marketing-crm.js'),
  read('../supabase/functions/lead-capture/index.ts'),
  read('../supabase/functions/agent-webhook/index.ts'),
  read('../../supabase/ai_marketing_setup.sql'),
  read('../supabase/migrations/20261228000100_pac_ai_marketing_crm.sql'),
  read('../supabase/migrations/20261227000100_pac_owner_service_display_names.sql'),
  read('../supabase/migrations/20261227000100_pac_owner_service_display_names.rollback.sql'),
  read('../supabase/migrations/20261227000200_customer_level_outstanding_collections.sql'),
  read('../../ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json'),
  read('../../ai-marketing-automation/workflows/2_daily_followup_and_reviews.json'),
  read('../../supabase/ai_marketing_setup.sql'),
  read('../../ai-marketing-automation/knowledge/prime-auto-care-service-policy.md')
]);

const sales = JSON.parse(salesText);
const followup = JSON.parse(followupText);
const assertReleaseGate = (sql, firstDdl, label) => {
  const gate = sql.indexOf('do $release_gate$');
  assert.ok(gate >= 0, label + ': missing fail-closed release gate');
  assert.ok(firstDdl >= 0 && gate < firstDdl, label + ': release gate must run before DDL');
  for (const key of [
    'app.pac_verified_backup_sha256',
    'app.pac_staging_validation_sha256',
    'app.pac_backup_restore_verified',
    'app.pac_owner_approval_reference'
  ]) assert.ok(sql.includes(key), label + ': missing ' + key);
  assert.ok(sql.includes('PAC_RELEASE_GATE_BLOCKED'), label + ': missing fail-closed exception');
};

// Public lead capture: one reviewed production origin, mandatory Turnstile,
// bounded per-isolate burst buckets. Distributed WAF limits remain necessary.
assert.match(leadCapture, /https:\/\/prime-auto-care-sigma\.vercel\.app/);
assert.doesNotMatch(leadCapture, /prime-auto-care-mz03200786-2785s-projects\.vercel\.app/);
assert.match(leadCapture, /await verifyTurnstile\(/);
assert.match(leadCapture, /MAX_RATE_LIMIT_BUCKETS=5000/);
assert.match(leadCapture, /bucket\.until<=now/);

// Inbound WhatsApp is never evidence of opt-in. STOP is narrowly recognised,
// recorded without an automated reply, and pending follow-ups are cleared.
assert.match(agent, /op==='opt_out_whatsapp'/);
assert.match(agent, /whatsapp_opt_in:false[\s\S]*?whatsapp_opt_out_at:now[\s\S]*?next_followup_at:null/);
assert.match(agent, /WHATSAPP_OPT_OUT/);
const normalizer = sales.nodes.find(n => n.name === 'Normalize Lead or WhatsApp Event');
assert.ok(normalizer);
assert.match(normalizer.parameters.jsCode, /const explicitOptIn=!inbound&&/);
assert.match(normalizer.parameters.jsCode, /const optOut= inbound&&/);
assert.equal(sales.connections['WhatsApp Opt-Out Request?'].main[0][0].node, 'Record WhatsApp Opt-Out');
assert.equal(sales.connections['WhatsApp Opt-Out Request?'].main[1][0].node, 'Find Existing Lead');
assert.ok(sales.nodes.some(n => n.name === 'Opt-Out Recorded - Do Not Reply'));

// AI service answers must be grounded in the current Owner service catalogue.
// Never expose rates to the language model or synthesize a price from memory.
assert.match(agent, /op==='get_service_catalogue_for_ai'/);
assert.match(agent, /washdesk_sync/);
assert.match(agent, /payload\.services/);
assert.match(agent, /quote_required:service\.quoteRequired===true/);
assert.match(agent, /public_booking_enabled:service\.publicBookingEnabled===true/);
assert.ok(agent.includes(String.raw`!/\bPPF\b/i.test(name)`), 'AI catalogue excludes PPF by whole-word name match');
assert.doesNotMatch(agent, /price:service\.price|prices:service\.prices/);
assert.match(servicePolicy, /PPF is not offered/);
assert.match(servicePolicy, /five fully paid eligible washes plus one free wash/);
assert.match(servicePolicy, /Taxi\/Commercial customers are not eligible/);
assert.match(servicePolicy, /Do not quote a numeric price/);
const serviceNode = sales.nodes.find(n => n.name === 'Fetch Approved Service Catalogue');
assert.ok(serviceNode, 'sales workflow fetches the live Owner service catalogue before Ollama');
assert.match(serviceNode.parameters.body, /get_service_catalogue_for_ai/);
assert.equal(sales.connections['Prepare AI Context'].main[0][0].node, 'Fetch Approved Service Catalogue');
assert.equal(sales.connections['Fetch Approved Service Catalogue'].main[0][0].node, 'Draft Cautious AI Customer Reply');
const ollama = sales.nodes.find(n => n.name === 'Draft Cautious AI Customer Reply');
assert.match(ollama.parameters.body, /Fetch Approved Service Catalogue/);
assert.match(ollama.parameters.body, /never offer PPF/i);
assert.match(ollama.parameters.body, /Do not state any numeric price/i);

// Consent must be re-fetched immediately after both timed waits.
assert.equal(sales.connections['Wait 30-90 Seconds'].main[0][0].node, 'Recheck WhatsApp Consent Before Send');
assert.equal(sales.connections['Consent Still Active Immediately Before Send?'].main[0][0].node, 'Owner Approval Required - No Automatic Message');
assert.equal(sales.connections['Consent Still Active Immediately Before Send?'].main[1][0].node, 'Consent Revoked During Wait - Do Not Send');
assert.equal(followup.connections['Wait 30-90 Seconds'].main[0][0].node, 'Recheck Follow-up Consent Before Send');
assert.equal(followup.connections['Consent Still Active Immediately Before Follow-up?'].main[0][0].node, 'Save Follow-up Draft for Owner Approval');
assert.equal(followup.connections['Consent Still Active Immediately Before Follow-up?'].main[1][0].node, 'Consent Revoked During Wait - Skip Follow-up');
const followupDraft = followup.nodes.find(n => n.name === 'Save Follow-up Draft for Owner Approval');
assert.match(followupDraft.parameters.body, /ai_draft_status:'awaiting_approval'/);
assert.equal(followup.nodes.find(n => n.name === 'Retired direct WhatsApp follow-up sender - use approved draft queue').disabled,true);
assert.equal(followup.nodes.find(n => n.name === 'Disabled review invitation sender - waiting for separate Owner approval').type,'n8n-nodes-base.noOp');

// Owner CRM controls: buttons only call Owner-scoped RPCs; status changes are
// confirmed and the database functions atomically append activity events.
assert.match(crm, /data-pac-ai-opt-out/);
assert.match(crm, /washdesk_owner_opt_out_whatsapp/);
assert.match(crm, /washdesk_owner_update_crm_lead_status/);
assert.match(crm, /window\.confirm/);
assert.match(aiMigration, /create or replace function public\.washdesk_owner_opt_out_whatsapp/);
assert.match(aiMigration, /create or replace function public\.washdesk_owner_update_crm_lead_status/);
assert.match(aiMigration, /m\.auth_user_id=v_owner[\s\S]*?m\.role='owner'/);
assert.match(aiMigration, /grant execute on function public\.washdesk_owner_opt_out_whatsapp\(uuid,text\) to authenticated/);
assert.match(aiMigration, /revoke all on function public\.washdesk_owner_opt_out_whatsapp\(uuid,text\) from public, anon/);
assert.match(aiMigration, /revoke all on function public\.washdesk_owner_update_crm_lead_status\(uuid,uuid,text\) from public, anon/);
assert.match(aiMigration, /WHATSAPP_OPT_OUT/);
assert.match(aiMigration, /LEAD_BOOKED/);
assert.match(aiMigration, /REVIEW_REQUESTED/);

// Forward and rollback service migrations require independent Owner approvals
// plus verified backup/restore/staging evidence before temporary DDL.
assertReleaseGate(serviceMigration, serviceMigration.search(/create\s+(temporary\s+)?table/i), 'service forward migration');
assert.match(serviceMigration, /app\.pac_owner_approved_service_catalogue/);
assertReleaseGate(serviceRollback, serviceRollback.search(/create\s+(temporary\s+)?table/i), 'service rollback');
assert.match(serviceRollback, /app\.pac_owner_approved_service_catalogue_rollback/);

// Collection migration: fail closed before any table/function DDL.
assertReleaseGate(collectionMigration, collectionMigration.search(/create\s+(temporary\s+)?table/i), 'customer collections migration');

// Versioned and standalone CRM schema use the same release evidence gates.
assertReleaseGate(aiMigration, aiMigration.search(/create\s+(temporary\s+)?table/i), 'versioned AI CRM migration');
assert.match(aiMigration, /app\.pac_owner_approved_secure_lead_model/);
assertReleaseGate(aiSchema, aiSchema.search(/create\s+(temporary\s+)?table/i), 'standalone AI CRM schema');
assert.match(aiSchema, /washdesk_owner_opt_out_whatsapp/);
assert.match(aiSchema, /washdesk_owner_update_crm_lead_status/);

console.log('PASS: PAC CRM hardening, WhatsApp consent, Owner RPCs and migration release gates');
