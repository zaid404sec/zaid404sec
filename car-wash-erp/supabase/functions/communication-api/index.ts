import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
};

type Channel = 'whatsapp' | 'sms' | 'voice';
type Purpose = 'marketing' | 'service' | 'invoice' | 'opening';

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
}
function env(name: string) { return Deno.env.get(name)?.trim() || ''; }
function normalizePhone(input: unknown): string {
  let digits = String(input || '').replace(/\D/g, '');
  if (digits.length === 10) digits = '91' + digits;
  if (!/^[1-9]\d{9,14}$/.test(digits)) throw new Error('Invalid customer mobile number.');
  return '+' + digits;
}
function secretPublishableKey() {
  const legacy = env('SUPABASE_ANON_KEY');
  if (legacy) return legacy;
  try {
    const values = JSON.parse(env('SUPABASE_PUBLISHABLE_KEYS') || '{}');
    return values.default || Object.values(values)[0] || '';
  } catch { return ''; }
}
function secretServiceKey() {
  const legacy = env('SUPABASE_SERVICE_ROLE_KEY');
  if (legacy) return legacy;
  try {
    const values = JSON.parse(env('SUPABASE_SECRET_KEYS') || '{}');
    return values.default || Object.values(values)[0] || '';
  } catch { return ''; }
}
function providerReadiness(config: any) {
  const waMissing = [
    !env('META_ACCESS_TOKEN') && 'META_ACCESS_TOKEN',
    !env('META_APP_SECRET') && 'META_APP_SECRET',
    !env('META_WEBHOOK_VERIFY_TOKEN') && 'META_WEBHOOK_VERIFY_TOKEN',
    !env('META_GRAPH_API_VERSION') && 'META_GRAPH_API_VERSION',
    !(config?.whatsapp_phone_number_id || env('META_PHONE_NUMBER_ID')) && 'WhatsApp Phone Number ID',
    !config?.whatsapp_marketing_template && 'WhatsApp marketing template',
    !config?.whatsapp_invoice_template && 'WhatsApp invoice template'
  ].filter(Boolean);
  const smsMissing = [
    !env('EXOTEL_API_KEY') && 'EXOTEL_API_KEY',
    !env('EXOTEL_API_TOKEN') && 'EXOTEL_API_TOKEN',
    !env('EXOTEL_WEBHOOK_TOKEN') && 'EXOTEL_WEBHOOK_TOKEN (delivery status callback)',
    !(config?.exotel_account_sid || env('EXOTEL_ACCOUNT_SID')) && 'Exotel Account SID',
    !config?.dlt_entity_id && 'DLT Entity ID',
    !config?.dlt_sender_id && 'DLT Sender ID / Header',
    !config?.dlt_promo_template_id && 'DLT promotional template ID',
    !config?.dlt_promo_template_text && 'Approved DLT promotional template text',
    !config?.dlt_service_template_id && 'DLT service template ID',
    !config?.dlt_service_template_text && 'Approved DLT service template text'
  ].filter(Boolean);
  const cli = String(config?.exotel_caller_id || env('EXOTEL_CALLER_ID') || '').replace(/\D/g, '');
  const voiceMissing = [
    !env('EXOTEL_API_KEY') && 'EXOTEL_API_KEY',
    !env('EXOTEL_API_TOKEN') && 'EXOTEL_API_TOKEN',
    !env('EXOTEL_WEBHOOK_TOKEN') && 'EXOTEL_WEBHOOK_TOKEN (delivery status callback)',
    !(config?.exotel_account_sid || env('EXOTEL_ACCOUNT_SID')) && 'Exotel Account SID',
    !cli && 'Exotel caller ID / ExoPhone',
    !config?.exotel_voice_flow_url && 'Approved Exotel voice flow URL',
    !config?.dlt_entity_id && 'TRAI Principal Entity / DLT Entity ID for commercial voice',
    !config?.dlt_voice_template_id && 'Registered voice content template ID',
    !config?.dlt_voice_template_text && 'Exact registered voice script',
    !/^1(?:40|60)\d{2,}$/.test(cli) && 'TRAI-compliant 140/160 caller ID'
  ].filter(Boolean);
  return {
    whatsapp: { ready: waMissing.length === 0, missing: waMissing },
    sms: { ready: smsMissing.length === 0, missing: smsMissing },
    voice: { ready: voiceMissing.length === 0, missing: voiceMissing },
    automationWorker: { ready: !!env('PAC_WORKER_SECRET') && env('PAC_CRON_SETUP_COMPLETE') === 'true', missing: [!env('PAC_WORKER_SECRET') && 'PAC_WORKER_SECRET', env('PAC_CRON_SETUP_COMPLETE') !== 'true' && 'Install the one-minute Supabase Vault/pg_cron schedule and set PAC_CRON_SETUP_COMPLETE=true'].filter(Boolean) }
  };
}
function attendanceChannelReadiness(channel: Channel, config: any) {
  if (channel === 'whatsapp') {
    const missing = [
      !env('META_ACCESS_TOKEN') && 'META_ACCESS_TOKEN',
      !env('META_APP_SECRET') && 'META_APP_SECRET (delivery status webhook)',
      !env('META_WEBHOOK_VERIFY_TOKEN') && 'META_WEBHOOK_VERIFY_TOKEN (delivery status webhook)',
      !env('META_GRAPH_API_VERSION') && 'META_GRAPH_API_VERSION',
      !(config?.whatsapp_phone_number_id || env('META_PHONE_NUMBER_ID')) && 'WhatsApp Phone Number ID',
      !config?.whatsapp_staff_attendance_template && 'Approved WhatsApp staff-attendance template (two body variables: name and message)'
    ].filter(Boolean);
    return { ready: missing.length === 0, missing };
  }
  if (channel === 'sms') {
    const missing = [
      !env('EXOTEL_API_KEY') && 'EXOTEL_API_KEY',
      !env('EXOTEL_API_TOKEN') && 'EXOTEL_API_TOKEN',
      !env('EXOTEL_WEBHOOK_TOKEN') && 'EXOTEL_WEBHOOK_TOKEN (delivery status callback)',
      !(config?.exotel_account_sid || env('EXOTEL_ACCOUNT_SID')) && 'Exotel Account SID',
      !config?.dlt_entity_id && 'DLT Entity ID',
      !config?.dlt_sender_id && 'DLT Sender ID / Header',
      !config?.dlt_service_template_id && 'Registered DLT service template ID',
      !config?.dlt_service_template_text && 'Exact registered DLT service template text'
    ].filter(Boolean);
    return { ready: missing.length === 0, missing };
  }
  const callerId = String(config?.exotel_caller_id || env('EXOTEL_CALLER_ID') || '').replace(/\D/g, '');
  const missing = [
    !env('EXOTEL_API_KEY') && 'EXOTEL_API_KEY',
    !env('EXOTEL_API_TOKEN') && 'EXOTEL_API_TOKEN',
    !env('EXOTEL_WEBHOOK_TOKEN') && 'EXOTEL_WEBHOOK_TOKEN (delivery status callback)',
    !(config?.exotel_account_sid || env('EXOTEL_ACCOUNT_SID')) && 'Exotel Account SID',
    !callerId && 'Exotel caller ID / ExoPhone',
    !/^1(?:40|60)\d{2,}$/.test(callerId) && 'TRAI-compliant 140/160 caller ID',
    !config?.exotel_voice_flow_url && 'Approved Exotel voice flow URL',
    !config?.dlt_entity_id && 'DLT Principal Entity ID',
    !config?.dlt_voice_template_id && 'Registered DLT voice template ID',
    !config?.dlt_voice_template_text && 'Exact registered DLT voice script'
  ].filter(Boolean);
  return { ready: missing.length === 0, missing };
}
async function loadWorkspace(service: any, userId: string) {
  const { data: member, error: memberError } = await service
    .from('washdesk_workspace_members').select('workspace_id,role').eq('auth_user_id', userId).maybeSingle();
  if (memberError || !member) throw new Error('This device is not paired with the Prime Auto Care workspace.');
  const { data: workspace, error: workspaceError } = await service
    .from('washdesk_workspaces').select('id,owner_auth_user_id,business_name').eq('id', member.workspace_id).single();
  if (workspaceError || !workspace?.owner_auth_user_id) throw new Error('The shared Prime Auto Care workspace owner could not be found.');
  const { data: sync, error: syncError } = await service
    .from('washdesk_sync').select('payload').eq('user_id', workspace.owner_auth_user_id).single();
  if (syncError || !sync?.payload) throw new Error('Cloud customer data is not available yet. Sync this device and retry.');
  const { data: settings } = await service
    .from('pac_communication_settings').select('*').eq('workspace_id', workspace.id).maybeSingle();
  return { member, workspace, payload: sync.payload, settings: settings || {} };
}
function allowedConfig(input: any) {
  const keys = [
    'whatsapp_business_number','whatsapp_phone_number_id','whatsapp_waba_id',
    'whatsapp_marketing_template','whatsapp_marketing_image_template','whatsapp_invoice_template','whatsapp_opening_template','whatsapp_language',
    'exotel_account_sid','exotel_region','exotel_caller_id','exotel_voice_flow_url',
    'dlt_entity_id','dlt_sender_id','dlt_promo_template_id','dlt_promo_template_text',
    'dlt_service_template_id','dlt_service_template_text','dlt_voice_template_id','dlt_voice_template_text',
    'server_opening_enabled','server_opening_time','server_opening_timezone',
    'server_opening_channels','server_opening_message',
    'staff_attendance_enabled','staff_attendance_channels','staff_attendance_events','whatsapp_staff_attendance_template'
  ];
  const out: Record<string, unknown> = {};
  for (const key of keys) if (input?.[key] !== undefined) out[key] = input[key];
  if (out.exotel_region && !['in','sg'].includes(String(out.exotel_region))) throw new Error('Unsupported Exotel region.');
  if (out.server_opening_channels && (!Array.isArray(out.server_opening_channels) ||
      out.server_opening_channels.some((x: string) => !['whatsapp','sms','voice'].includes(x)))) {
    throw new Error('Opening announcement channels are invalid.');
  }
  if (out.server_opening_time && !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(String(out.server_opening_time))) {
    throw new Error('Enter the opening schedule in 24-hour time.');
  }
  if (out.server_opening_timezone && !['Asia/Kolkata'].includes(String(out.server_opening_timezone))) {
    throw new Error('Only Asia/Kolkata is currently supported for the Prime Auto Care opening schedule.');
  }
  if (out.whatsapp_phone_number_id && !/^\d{5,30}$/.test(String(out.whatsapp_phone_number_id))) throw new Error('WhatsApp Phone Number ID is invalid.');
  if (out.staff_attendance_channels && (!Array.isArray(out.staff_attendance_channels) ||
      out.staff_attendance_channels.some((x: string) => !['whatsapp','sms','voice'].includes(x)))) {
    throw new Error('Staff attendance message channels are invalid.');
  }
  if (out.staff_attendance_events && (!Array.isArray(out.staff_attendance_events) ||
      out.staff_attendance_events.some((x: string) => !['check_in','lunch_start','lunch_end','check_out'].includes(x)))) {
    throw new Error('Staff attendance event selection is invalid.');
  }
  if (out.whatsapp_staff_attendance_template && !/^[a-z0-9_]{3,128}$/i.test(String(out.whatsapp_staff_attendance_template))) {
    throw new Error('WhatsApp staff attendance template name is invalid.');
  }
  if (out.staff_attendance_enabled !== undefined && typeof out.staff_attendance_enabled !== 'boolean') {
    throw new Error('Staff attendance messaging enabled must be true or false.');
  }
  if (out.staff_attendance_channels && (!Array.isArray(out.staff_attendance_channels) ||
      out.staff_attendance_channels.length > 3 ||
      new Set(out.staff_attendance_channels).size !== out.staff_attendance_channels.length)) {
    throw new Error('Choose unique staff attendance delivery channels.');
  }
  if (out.staff_attendance_events && (!Array.isArray(out.staff_attendance_events) ||
      out.staff_attendance_events.length > 4 ||
      new Set(out.staff_attendance_events).size !== out.staff_attendance_events.length)) {
    throw new Error('Choose unique staff attendance events.');
  }
  if (out.whatsapp_waba_id && !/^\d{5,30}$/.test(String(out.whatsapp_waba_id))) throw new Error('WhatsApp Business Account ID is invalid.');
  if (out.dlt_entity_id && !/^\d{10,25}$/.test(String(out.dlt_entity_id))) throw new Error('DLT Entity ID format is invalid.');
  return out;
}
function addJob(rows: any[], args: { workspaceId: string; customer: any; channel: Channel; purpose: Purpose; payload: any; campaignId: string; key: string; scheduledAt?: string }) {
  const customer = args.customer;
  rows.push({
    workspace_id: args.workspaceId,
    campaign_id: args.campaignId,
    customer_id: String(customer.id),
    channel: args.channel,
    purpose: args.purpose,
    recipient_e164: normalizePhone(customer.phone),
    recipient_name: String(customer.name || 'Customer').slice(0, 100),
    status: 'queued',
    payload: args.payload,
    idempotency_key: args.key,
    scheduled_at: args.scheduledAt || new Date().toISOString(),
    max_attempts: 5
  });
}
async function storeMedia(service: any, workspaceId: string, rawBase64: string, mime: string, ext: string) {
  if (!['image/jpeg','image/png','image/webp','application/pdf'].includes(mime)) throw new Error('Unsupported campaign attachment type.');
  const clean = rawBase64.replace(/^data:[^,]+,/, '');
  if (clean.length > 14_000_000) throw new Error('Attachment is too large (maximum 10 MB).');
  const bytes = Uint8Array.from(atob(clean), c => c.charCodeAt(0));
  const path = `${workspaceId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await service.storage.from('pac-communication-media').upload(path, bytes, { contentType: mime, upsert: false });
  if (error) throw new Error('Could not securely store the message attachment: ' + error.message);
  return path;
}
async function insertJobs(service: any, rows: any[]) {
  if (!rows.length) return { queued: 0, duplicate: 0 };
  const { data, error } = await service.from('pac_communication_jobs')
    .upsert(rows, { onConflict: 'workspace_id,idempotency_key', ignoreDuplicates: true })
    .select('id');
  if (error) throw error;
  return { queued: data?.length || 0, duplicate: rows.length - (data?.length || 0) };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'POST required.' }, 405);
  try {
    const url = env('SUPABASE_URL');
    const anon = secretPublishableKey();
    const serviceKey = secretServiceKey();
    if (!url || !anon || !serviceKey) throw new Error('Supabase server environment is incomplete.');
    const bearer = req.headers.get('Authorization') || '';
    const token = bearer.replace(/^Bearer\s+/i, '');
    if (!token) return json({ error: 'Sign in to the paired Prime Auto Care workspace first.' }, 401);
    const authClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await authClient.auth.getUser(token);
    if (authError || !authData?.user) return json({ error: 'The device session expired. Reconnect this device to cloud sync.' }, 401);
    const service = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const body = await req.json();
    const action = String(body?.action || '');
    const context = await loadWorkspace(service, authData.user.id);
    const { member, workspace, payload } = context;
    const settings = context.settings || {};
    const readiness = providerReadiness(settings);

    if (action === 'status') {
      const { data: recent } = await service.from('pac_communication_jobs')
        .select('id,channel,purpose,recipient_name,status,provider_status,error_message,created_at,scheduled_at')
        .eq('workspace_id', workspace.id).order('created_at', { ascending: false }).limit(30);
      const attendanceProviders = Object.fromEntries((['whatsapp','sms','voice'] as Channel[]).map(channel => [channel,attendanceChannelReadiness(channel,settings)]));
      return json({ ok: true, workspace: { name: workspace.business_name, role: member.role }, providers: readiness, attendance_providers: attendanceProviders, config: settings, jobs: recent || [] });
    }

    if (action === 'save-config') {
      if (member.role !== 'owner') return json({ error: 'Only the Prime Auto Care workspace owner can configure messaging providers.' }, 403);
      const fields = allowedConfig(body.config || {});
      const mergedConfig={...settings,...fields};
      const readinessAfterSave=providerReadiness(mergedConfig);
      if (mergedConfig.staff_attendance_enabled === true) {
        const events = Array.isArray(mergedConfig.staff_attendance_events) ? mergedConfig.staff_attendance_events : [];
        const channels = Array.isArray(mergedConfig.staff_attendance_channels) ? mergedConfig.staff_attendance_channels : [];
        if (!events.length || !channels.length) {
          return json({ error:'Select at least one attendance event and one delivery channel before enabling staff messages.' },409);
        }
        if (!readinessAfterSave.automationWorker.ready) {
          return json({ error:'Staff attendance automation cannot be enabled until the secure delivery worker is scheduled.', missing:readinessAfterSave.automationWorker.missing },409);
        }
        const missing = channels.flatMap((channel:string) => attendanceChannelReadiness(channel as Channel,mergedConfig).missing);
        if (missing.length) return json({ error:'Complete the selected provider setup before enabling staff attendance messages.', missing:[...new Set(missing)] },409);
      }
      if(mergedConfig.server_opening_enabled){
        const channels=mergedConfig.server_opening_channels||[];
        const missing=Array.from(new Set(channels.flatMap((channel:string)=>readinessAfterSave[channel as Channel]?.missing||[])));
        if(!readinessAfterSave.automationWorker.ready)missing.push(...readinessAfterSave.automationWorker.missing);
        if(channels.includes('whatsapp')&&!mergedConfig.whatsapp_opening_template)missing.push('Approved WhatsApp opening template');
        if(channels.includes('sms')&&(!mergedConfig.dlt_promo_template_id||!mergedConfig.dlt_promo_template_text))missing.push('Approved DLT promotional SMS template');
        if(channels.includes('voice')&&(!mergedConfig.dlt_voice_template_id||!mergedConfig.dlt_voice_template_text))missing.push('Registered DLT voice script/template');
        if(missing.length)return json({error:'Complete the provider configuration before enabling the unattended opening schedule.',missing:[...new Set(missing)]},409);
      }
      const { data: saved, error } = await service.from('pac_communication_settings')
        .upsert({ workspace_id: workspace.id, ...fields, updated_by: authData.user.id, updated_at: new Date().toISOString() }, { onConflict: 'workspace_id' })
        .select('*').single();
      if (error) throw error;
      return json({ ok: true, config: saved, providers: providerReadiness(saved) });
    }

    if (action === 'campaign') {
      if (member.role !== 'owner') return json({ error: 'Only the workspace owner can start bulk communication campaigns.' }, 403);
      const channel = String(body.channel || '') as Channel;
      if (!['whatsapp','sms','voice'].includes(channel)) throw new Error('Choose WhatsApp, SMS or voice.');
      const message = String(body.message || '').trim();
      if (!message || message.length > 900) throw new Error('Enter a message of 1–900 characters.');
      if(channel==='voice'&&message.length>55)throw new Error('Voice campaign messages must be 55 characters or fewer for the configured Exotel flow.');
      const scheduledAt = body.scheduled_at ? new Date(body.scheduled_at) : new Date();
      if (Number.isNaN(scheduledAt.getTime()) || scheduledAt.getTime() < Date.now() - 60_000 || scheduledAt.getTime() > Date.now() + 30*24*60*60*1000) {
        throw new Error('Campaign schedule must be now or within the next 30 days.');
      }
      const ready = readiness[channel];
      if (!ready.ready) return json({ error: `${channel.toUpperCase()} provider is not ready.`, missing: ready.missing }, 409);
      if (!readiness.automationWorker.ready) return json({ error:'The server-side delivery worker is not fully scheduled yet.', missing:readiness.automationWorker.missing },409);
      const ids:string[] = Array.isArray(body.customer_ids) ? [...new Set((body.customer_ids as unknown[]).map((id:unknown) => String(id)))].slice(0, 1000) : [];
      if (!ids.length) throw new Error('Select at least one customer.');
      const customers:any[] = Array.isArray(payload.customers) ? payload.customers as any[] : [];
      const lookup = new Map<string,any>(customers.map((c:any) => [String(c.id), c] as [string,any]));
      const selected:any[] = ids.map(id => lookup.get(id)).filter((customer:any): customer is any => Boolean(customer));
      const consent = channel === 'whatsapp'
        ? (c: any) => c.waOptIn === true
        : channel === 'sms' ? (c: any) => c.smsOptIn === true
        : (c: any) => c.voiceOptIn === true;
      const eligible = selected.filter((c: any) => consent(c) && c.phone);
      if (!eligible.length) throw new Error(`No selected customers have valid ${channel.toUpperCase()} marketing consent.`);
      const campaignId = crypto.randomUUID();
      let mediaPath: string | null = null;
      if (body.attachment?.base64) {
        if (!settings.whatsapp_marketing_image_template) return json({ error:'Add an approved WhatsApp image-header template name before attaching a campaign image.' },409);
        const mime = String(body.attachment.mime || '');
        const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
        mediaPath = await storeMedia(service, workspace.id, String(body.attachment.base64), mime, ext);
      }
      const rows: any[] = [];
      for (const customer of eligible) {
        const payloadJob: any = {
          template_name: channel === 'whatsapp' ? (mediaPath ? settings.whatsapp_marketing_image_template : settings.whatsapp_marketing_template) : undefined,
          language: settings.whatsapp_language || 'en',
          message,
          dlt_template_id: settings.dlt_promo_template_id,
          dlt_template_text: settings.dlt_promo_template_text,
          dlt_entity_id: settings.dlt_entity_id,
          dlt_sender_id: settings.dlt_sender_id,
          exotel_caller_id: settings.exotel_caller_id,
          voice_flow_url: settings.exotel_voice_flow_url,
          media_path: mediaPath,
          media_mime: body.attachment?.mime || null,
          media_filename: body.attachment?.name || 'prime-auto-care-offer'
        };
        if (channel === 'voice' && !/^1(?:40|60)\d{2,}$/.test(String(settings.exotel_caller_id || '').replace(/\D/g,''))) {
          throw new Error('Automated commercial voice calls require an approved 140/160 series caller ID in India.');
        }
        if (channel === 'voice') {
          if (!settings.dlt_voice_template_id || !settings.dlt_voice_template_text || !settings.dlt_entity_id) {
            throw new Error('Register your voice script/template and Principal Entity on DLT before queuing commercial voice calls.');
          }
          const variables: Record<string,string> = {
            name:String(customer.name || 'Customer'),
            message,
            business:String(workspace.business_name || 'Prime Auto Care')
          };
          let spoken = String(settings.dlt_voice_template_text);
          for (const [key,value] of Object.entries(variables)) spoken=spoken.replaceAll(`{${key}}`,value);
          if (/\{[a-z_]+\}/i.test(spoken)) throw new Error('The registered voice script contains an unsupported variable.');
          if (spoken.length > 120) throw new Error(`The rendered registered voice script for ${customer.name} is longer than 120 characters. Shorten the approved DLT voice template.`);
          payloadJob.message=spoken;
          payloadJob.voice_text=spoken;
          payloadJob.dlt_voice_template_id=settings.dlt_voice_template_id;
          payloadJob.dlt_voice_template_text=settings.dlt_voice_template_text;
        }
        addJob(rows, { workspaceId: workspace.id, customer, channel, purpose: 'marketing', payload: payloadJob, campaignId, key: `campaign:${campaignId}:${customer.id}:${channel}`, scheduledAt: scheduledAt.toISOString() });
      }
      const inserted = await insertJobs(service, rows);
      return json({ ok: true, campaign_id: campaignId, selected: ids.length, eligible: eligible.length, ...inserted, skipped_consent: selected.length-eligible.length, scheduled_at: scheduledAt.toISOString() });
    }

    if (action === 'staff-attendance') {
      if (member.role !== 'owner') return json({ error:'Only the workspace owner can queue attendance messages.' },403);
      if (settings.staff_attendance_enabled !== true) return json({ error:'Staff attendance messaging is disabled in Communication Settings.' },409);
      const enabledEvents = Array.isArray(settings.staff_attendance_events) ? settings.staff_attendance_events.map(String) : [];
      const channels = Array.isArray(settings.staff_attendance_channels) ? settings.staff_attendance_channels as Channel[] : [];
      if (!enabledEvents.length || !channels.length) return json({ error:'Choose at least one attendance event and one delivery channel in Communication Settings.' },409);
      if (!readiness.automationWorker.ready) return json({ error:'The secure server-side delivery worker is not scheduled.', missing:readiness.automationWorker.missing },409);
      const eventField: Record<string,string> = {
        check_in:'checkIn', lunch_start:'lunchStart', lunch_end:'lunchEnd', check_out:'checkOut'
      };
      const eventLabels: Record<string,string> = {
        check_in:'check-in / arrival', lunch_start:'lunch break start', lunch_end:'lunch break end / return', check_out:'check-out / departure'
      };
      const requests = Array.isArray(body.events) ? body.events.slice(0,80) : [];
      if (!requests.length) throw new Error('There are no changed attendance times to message.');
      const channelMissing = channels.flatMap(channel => attendanceChannelReadiness(channel,settings).missing);
      if (channelMissing.length) {
        return json({ error:'Attendance messages are not queued because a selected provider is not ready.', missing:[...new Set(channelMissing)] },409);
      }
      const staffRows:any[] = Array.isArray(payload.staff) ? payload.staff as any[] : [];
      const attendanceRows:any[] = Array.isArray(payload.attendance) ? payload.attendance as any[] : [];
      const todayIST = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
      const rows:any[] = [];
      let skipped = 0;
      const seen = new Set<string>();
      for (const request of requests) {
        const staffId = String(request?.staff_id || '');
        const eventType = String(request?.event_type || '');
        const date = String(request?.date || '');
        const eventTime = String(request?.value || '');
        const dedupe = [staffId,eventType,date,eventTime].join('|');
        if (!staffId || seen.has(dedupe) || !enabledEvents.includes(eventType) || !eventField[eventType] ||
            !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < '2026-11-14' || date > todayIST ||
            !/^([01]\d|2[0-3]):[0-5]\d$/.test(eventTime)) {
          skipped++;
          continue;
        }
        seen.add(dedupe);
        const staff = staffRows.find((item:any) => String(item.id) === staffId);
        if (!staff?.phone || String(staff.phone).trim().length < 8) { skipped++; continue; }
        const savedAttendance = attendanceRows.find((item:any) =>
          String(item.staffId || '') === staffId && String(item.date || '') === date
        );
        if (!savedAttendance || String(savedAttendance[eventField[eventType]] || '') !== eventTime ||
            !['Present','Half Day'].includes(String(savedAttendance.status || ''))) {
          skipped++;
          continue;
        }
        const eventLabel = eventLabels[eventType];
        const businessName = String(workspace.business_name || 'Prime Auto Care');
        const dateLabel = new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric'})
          .format(new Date(date+'T12:00:00+05:30'));
        const message = 'Hello '+String(staff.name || 'Team member')+', your '+eventLabel+' was recorded for '+dateLabel+' at '+eventTime+' IST. — '+businessName+'.';
        for (const channel of channels) {
          const payloadJob:any = { message, language:settings.whatsapp_language || 'en', event_type:eventType, attendance_date:date, attendance_time:eventTime, staff_id:staffId };
          if (channel === 'whatsapp') {
            payloadJob.template_name = settings.whatsapp_staff_attendance_template;
          } else if (channel === 'sms') {
            payloadJob.dlt_template_id = settings.dlt_service_template_id;
            payloadJob.dlt_template_text = settings.dlt_service_template_text;
            payloadJob.dlt_entity_id = settings.dlt_entity_id;
            payloadJob.dlt_sender_id = settings.dlt_sender_id;
            payloadJob.text_values = { name:String(staff.name || 'Team member'), event:eventLabel, date:dateLabel, time:eventTime, business:businessName, message };
          } else {
            let voiceText = String(settings.dlt_voice_template_text || '');
            const values:Record<string,string> = { name:String(staff.name || 'Team member'), event:eventLabel, date:dateLabel, time:eventTime, business:businessName, message };
            for (const [key,value] of Object.entries(values)) voiceText = voiceText.replaceAll('{'+key+'}',value);
            if (/\{[a-z_]+\}/i.test(voiceText) || voiceText.length > 120) { skipped++; continue; }
            payloadJob.voice_text = voiceText;
            payloadJob.message = voiceText;
            payloadJob.dlt_voice_template_id = settings.dlt_voice_template_id;
            payloadJob.dlt_voice_template_text = settings.dlt_voice_template_text;
            payloadJob.dlt_entity_id = settings.dlt_entity_id;
            payloadJob.exotel_caller_id = settings.exotel_caller_id;
            payloadJob.voice_flow_url = settings.exotel_voice_flow_url;
          }
          const staffRecipient = { id:staffId, name:String(staff.name || 'Team member'), phone:String(staff.phone) };
          addJob(rows,{workspaceId:workspace.id,customer:staffRecipient,channel,purpose:'service',payload:payloadJob,campaignId:crypto.randomUUID(),key:'attendance:'+date+':'+staffId+':'+eventType+':'+eventTime+':'+channel});
        }
      }
      const inserted = await insertJobs(service,rows);
      return json({ ok:true, events_received:requests.length, queued:inserted.queued, duplicate:inserted.duplicate, skipped });
    }

    if (action === 'staff-message') {
      if (member.role !== 'owner') return json({ error:'Only the Prime Auto Care workspace owner can send staff messages.' },403);
      const channel = String(body.channel || '') as Channel;
      if (!['whatsapp','sms','voice'].includes(channel)) throw new Error('Choose WhatsApp, SMS or voice for the staff message.');
      const message = String(body.message || '').trim();
      if (!message || message.length > 900) throw new Error('Enter a staff message of 1–900 characters.');
      if (channel === 'voice' && message.length > 55) throw new Error('Keep voice message text to 55 characters or fewer.');
      if (!readiness.automationWorker.ready) {
        return json({ error:'The secure server-side delivery worker is not scheduled.', missing:readiness.automationWorker.missing },409);
      }
      const provider = attendanceChannelReadiness(channel,settings);
      if (!provider.ready) {
        return json({ error:channel.toUpperCase()+' staff messaging is not configured.', missing:provider.missing },409);
      }
      const requestId = String(body.request_id || '');
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) {
        throw new Error('A valid message request ID is required for duplicate protection.');
      }
      const selectedIds = Array.isArray(body.staff_ids)
        ? [...new Set((body.staff_ids as unknown[]).map((id:unknown)=>String(id).trim()).filter(Boolean))]
        : [];
      if (!selectedIds.length) throw new Error('Select at least one staff member.');
      if (selectedIds.length > 30) throw new Error('Select no more than 30 staff members per message.');
      const staffRows:any[] = Array.isArray(payload.staff) ? payload.staff as any[] : [];
      const staffById = new Map<string,any>(staffRows.map((staff:any)=>[String(staff.id),staff] as [string,any]));
      const missingIds = selectedIds.filter(id=>!staffById.has(id));
      if (missingIds.length) throw new Error('One or more selected staff records are no longer available. Refresh the Staff page and select the current records again.');
      const recipients = selectedIds.map(id=>staffById.get(id));
      const invalidPhones = recipients.filter(staff=>{
        try { normalizePhone(staff?.phone); return false; }
        catch { return true; }
      });
      if (invalidPhones.length) {
        throw new Error('Add a valid mobile number for: '+invalidPhones.map(staff=>String(staff.name||'Selected staff')).join(', ')+'. No messages were queued.');
      }
      const businessName = String(workspace.business_name || 'Prime Auto Care');
      const now = new Date();
      const dateLabel = new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric'}).format(now);
      const timeLabel = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hour12:false}).format(now);
      const rows:any[] = [];
      for (const staff of recipients) {
        const staffName = String(staff.name || 'Team member').slice(0,100);
        const payloadJob:any = { message, language:settings.whatsapp_language || 'en', staff_direct:true, staff_id:String(staff.id) };
        if (channel === 'whatsapp') {
          payloadJob.template_name = settings.whatsapp_staff_attendance_template;
        } else if (channel === 'sms') {
          payloadJob.dlt_template_id = settings.dlt_service_template_id;
          payloadJob.dlt_template_text = settings.dlt_service_template_text;
          payloadJob.dlt_entity_id = settings.dlt_entity_id;
          payloadJob.dlt_sender_id = settings.dlt_sender_id;
          payloadJob.text_values = { name:staffName, message, business:businessName, event:'manual staff update', date:dateLabel, time:timeLabel };
        } else {
          let voiceText = String(settings.dlt_voice_template_text || '');
          for (const [key,value] of Object.entries({name:staffName,message,business:businessName,event:'manual staff update',date:dateLabel,time:timeLabel})) {
            voiceText = voiceText.replaceAll('{'+key+'}',value);
          }
          if (/\{[a-z_]+\}/i.test(voiceText) || voiceText.length > 120) {
            throw new Error('The registered DLT voice script must resolve {name}, {message} and {business}, and fit within 120 characters. No messages were queued.');
          }
          payloadJob.message = voiceText;
          payloadJob.voice_text = voiceText;
          payloadJob.dlt_voice_template_id = settings.dlt_voice_template_id;
          payloadJob.dlt_voice_template_text = settings.dlt_voice_template_text;
          payloadJob.dlt_entity_id = settings.dlt_entity_id;
          payloadJob.exotel_caller_id = settings.exotel_caller_id;
          payloadJob.voice_flow_url = settings.exotel_voice_flow_url;
        }
        addJob(rows,{
          workspaceId:workspace.id,
          customer:staff,
          channel,
          purpose:'service',
          payload:payloadJob,
          campaignId:requestId,
          key:'staff-manual:'+requestId+':'+String(staff.id)+':'+channel
        });
      }
      const inserted = await insertJobs(service,rows);
      return json({
        ok:true,
        status:'queued',
        campaign_id:requestId,
        selected:recipients.length,
        queued:inserted.queued,
        duplicate:inserted.duplicate,
        message:'Messages are queued individually for the selected staff. Provider acceptance and delivery callbacks are tracked separately.'
      });
    }

    if (action === 'invoice') {
      const invoice = body.invoice || {};
      const customer = (Array.isArray(payload.customers) ? payload.customers : []).find((c: any) => String(c.id) === String(invoice.customerId));
      if (!customer?.phone) throw new Error('Invoice customer or saved mobile number could not be found in the shared customer database.');
      if (!readiness.automationWorker.ready) return json({ error:'The server-side delivery worker is not fully scheduled yet.', missing:readiness.automationWorker.missing },409);
      const channels: Channel[] = [];
      if (customer.waServiceOptIn === true) channels.push('whatsapp');
      if (customer.smsServiceOptIn === true) channels.push('sms');
      if (!channels.length) return json({ ok: true, queued: 0, skipped: 'Customer has not opted in to automatic invoice notifications. Use manual Share PDF / WhatsApp.' });
      if (body.pdf?.base64) {
        const mime = String(body.pdf.mime || 'application/pdf');
        if (mime !== 'application/pdf') throw new Error('Invoice attachment must be a PDF.');
      }
      const pdfPath = body.pdf?.base64
        ? await storeMedia(service, workspace.id, String(body.pdf.base64), 'application/pdf', 'pdf')
        : null;
      const rows: any[] = [];
      const invoiceNumber = String(invoice.number || '');
      const total = String(invoice.total || '');
      const paid = String(invoice.paid || '');
      const balance = String(invoice.balance || '');
      const date = String(invoice.date || '');
      const vehicle = String(invoice.vehicle || '');
      for (const channel of channels) {
        if (!readiness[channel].ready) continue;
        if(channel==='sms'&&(!settings.dlt_service_template_id||!settings.dlt_service_template_text))continue;
        const payloadJob: any = channel === 'whatsapp' ? {
          template_name: settings.whatsapp_invoice_template,
          language: settings.whatsapp_language || 'en',
          body_params: [String(customer.name || 'Customer'), invoiceNumber, date, total, paid, balance, vehicle],
          document_path: pdfPath,
          document_filename: String(body.pdf?.filename || `Invoice-${invoiceNumber}.pdf`)
        } : {
          dlt_template_id: settings.dlt_service_template_id,
          dlt_template_text: settings.dlt_service_template_text,
          dlt_entity_id: settings.dlt_entity_id,
          dlt_sender_id: settings.dlt_sender_id,
          text_values: { name: customer.name || 'Customer', invoice_number: invoiceNumber, date, total, paid, balance, vehicle }
        };
        addJob(rows, { workspaceId: workspace.id, customer, channel, purpose: 'invoice', payload: payloadJob, campaignId: invoice.id || crypto.randomUUID(), key: `invoice:${invoice.id}:${channel}` });
      }
      const inserted = await insertJobs(service, rows);
      return json({ ok: true, queued: inserted.queued, duplicate: inserted.duplicate, skipped: channels.filter(c => !readiness[c].ready) });
    }

    if (action === 'jobs') {
      if (member.role !== 'owner') return json({ error: 'Only the workspace owner can view customer campaign recipient history.' }, 403);
      const { data: jobs, error } = await service.from('pac_communication_jobs')
        .select('id,campaign_id,customer_id,recipient_e164,channel,purpose,recipient_name,status,provider_status,error_message,created_at,scheduled_at,sent_at,delivered_at')
        .eq('workspace_id', workspace.id).order('created_at', { ascending: false }).limit(100);
      if (error) throw error;
      return json({ ok: true, jobs: jobs || [] });
    }
    return json({ error: 'Unknown communications action.' }, 400);
  } catch (error) {
    console.error('Prime Auto Care communication API:', error);
    return json({ error: error instanceof Error ? error.message : 'Communication request failed.' }, 400);
  }
});
