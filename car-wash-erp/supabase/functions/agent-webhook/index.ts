import { createClient } from 'npm:@supabase/supabase-js@2.49.1';

function env(name: string) { return Deno.env.get(name)?.trim() || ''; }
function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type':'application/json', 'Cache-Control':'no-store' }
  });
}
function constantTimeEqual(a: string, b: string) {
  if (!a || !b || a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return mismatch === 0;
}
async function hashRunnerToken(token:string) {
  const bytes=new TextEncoder().encode(token);
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  return [...new Uint8Array(hash)].map(value=>value.toString(16).padStart(2,'0')).join('');
}
async function hashContent(content:string) {
  const bytes=new TextEncoder().encode(content);
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  return [...new Uint8Array(hash)].map(value=>value.toString(16).padStart(2,'0')).join('');
}
function normalisePhone(value: unknown) {
  let digits = String(value || '').replace(/\D/g,'');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) digits = '91' + digits;
  else if (digits.length === 11 && digits.startsWith('0') && /^[6-9]\d{9}$/.test(digits.slice(1))) digits = '91' + digits.slice(1);
  if (digits.length < 8 || digits.length > 15 || !/^[1-9]\d+$/.test(digits)) {
    throw new Error('The phone number is invalid.');
  }
  return '+' + digits;
}
function cleanText(value: unknown, max: number, required = false) {
  const text = String(value ?? '').trim();
  if (required && !text) throw new Error('A required text field is missing.');
  return text.slice(0,max);
}
function admin() {
  const url = env('SUPABASE_URL');
  const key = env('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('The secure Supabase server configuration is incomplete.');
  return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
}
const allowedSources = new Set(['Vercel_Main','Vercel_Booking','Instagram_DM','Local_Scraper','WhatsApp_Inbound']);
const allowedStatuses = new Set(['New','AI_Explained','Interested','Booked','Review_Requested']);
const allowedActions = new Set(['LEAD_CREATED','AI_EXPLAINED','LEAD_INTERESTED','FOLLOWUP_SENT','REVIEW_SENT','IG_POSTED','CAMPAIGN_PUBLISHED','WHATSAPP_OPT_OUT','CAMPAIGN_DRAFTED','OWNER_APPROVED','OWNER_REJECTED','JOB_FAILED','RUNNER_HEARTBEAT']);

async function workspaceId(db: any) {
  const {data,error} = await db.from('washdesk_workspaces')
    .select('id,owner_auth_user_id').eq('singleton_key',true).single();
  if(error || !data?.id || !data?.owner_auth_user_id) throw new Error('The Prime Auto Care Owner workspace is not available.');
  return {id:data.id,ownerAuthUserId:data.owner_auth_user_id};
}
async function logEvent(db: any, workspace: string, action: string, description: string, leadId: string | null = null, campaignId: string | null = null, details: any = {}) {
  if(!allowedActions.has(action)) throw new Error('The activity type is not allowed.');
  const {error} = await db.from('agent_activity_logs').insert({
    workspace_id:workspace, action_type:action, lead_id:leadId, campaign_id:campaignId,
    details:details&&typeof details==='object'&&!Array.isArray(details)?details:{},
    description:cleanText(description,1000,true)
  });
  if(error) throw new Error('Agent activity could not be saved.');
}
async function createLead(db: any, workspace: string, body: any) {
  const name=cleanText(body.name,120,true);
  const phone=normalisePhone(body.phone);
  const email=cleanText(body.email,254);
  if(email && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) throw new Error('The email address is invalid.');
  const source=cleanText(body.source,40,true);
  if(!allowedSources.has(source)) throw new Error('The enquiry source is not allowed.');
  const optIn=body.whatsapp_opt_in === true;
  const now=new Date().toISOString();
  const update:any={name,phone,updated_at:now};
  if(email)update.email=email;
  if(optIn){
    update.whatsapp_opt_in=true;
    update.whatsapp_opt_in_at=now;
    update.whatsapp_opt_in_source=cleanText(body.whatsapp_opt_in_source||source,80);
    update.whatsapp_opt_out_at=null;
  }
  const {data:existing,error:lookupError}=await db.from('marketing_leads')
    .select('id,name,phone,email,source,status,created_at,whatsapp_opt_in,whatsapp_opt_out_at')
    .eq('workspace_id',workspace).eq('phone',phone).maybeSingle();
  if(lookupError)throw new Error('The existing customer lead could not be checked safely.');
  let data:any=null,created=false;
  if(existing){
    const result=await db.from('marketing_leads').update(update)
      .eq('workspace_id',workspace).eq('id',existing.id)
      .select('id,name,phone,email,source,status,created_at,whatsapp_opt_in').single();
    if(result.error||!result.data)throw new Error('The existing customer lead could not be updated safely.');
    data=result.data;
  }else{
    const insert=await db.from('marketing_leads').insert({
      workspace_id:workspace,name,phone,email:email||null,source,status:'New',
      ai_summary:null,whatsapp_opt_in:optIn,whatsapp_opt_in_at:optIn?now:null,
      whatsapp_opt_in_source:optIn?cleanText(body.whatsapp_opt_in_source||source,80):null,next_followup_at:null
    }).select('id,name,phone,email,source,status,created_at,whatsapp_opt_in').single();
    if(insert.error?.code==='23505'){
      const {data:raceWinner,error:raceLookupError}=await db.from('marketing_leads')
        .select('id').eq('workspace_id',workspace).eq('phone',phone).maybeSingle();
      if(raceLookupError||!raceWinner)throw new Error('The concurrent lead could not be reconciled safely.');
      const retry=await db.from('marketing_leads').update(update).eq('workspace_id',workspace).eq('id',raceWinner.id)
        .select('id,name,phone,email,source,status,created_at,whatsapp_opt_in').single();
      if(retry.error||!retry.data)throw new Error('The concurrent lead update was not saved.');
      data=retry.data;
    }else{
      if(insert.error||!insert.data)throw new Error('The customer lead could not be saved.');
      data=insert.data;created=true;
    }
  }
  if(created) await logEvent(db,workspace,'LEAD_CREATED','New lead received from '+source+'.',data.id);
  return {...data,duplicate:!created};
}
async function findLeadByPhone(db: any, workspace: string, phone: string) {
  const {data,error}=await db.from('marketing_leads')
    .select('id,name,phone,email,source,status,ai_summary,whatsapp_opt_in,whatsapp_opt_out_at,next_followup_at')
    .eq('workspace_id',workspace).eq('phone',phone)
    .order('created_at',{ascending:false}).limit(1).maybeSingle();
  if(error) throw new Error('The matching customer lead could not be loaded.');
  return data;
}

async function listAiServiceCatalogue(db: any, workspace: string) {
  const {data:owner,error:ownerError}=await db.from('washdesk_workspaces')
    .select('owner_auth_user_id').eq('id',workspace).single();
  if(ownerError||!owner?.owner_auth_user_id) throw new Error('The approved service catalogue is not available.');
  const {data:sync,error:syncError}=await db.from('washdesk_sync')
    .select('payload').eq('user_id',owner.owner_auth_user_id).maybeSingle();
  if(syncError||!sync?.payload||!Array.isArray(sync.payload.services)) {
    throw new Error('The approved service catalogue could not be read safely.');
  }
  const services=sync.payload.services
    .filter((service:any)=>{
      if(!service||typeof service!=='object') return false;
      if(service.active===false||service.isActive===false||service.enabled===false||service.status==='inactive') return false;
      const name=String(service.name||'').trim();
      const description=String(service.description||'');
      return !!name&&!/\bPPF\b/i.test(name)&&!/\bPPF\b/i.test(description);
    })
    .map((service:any)=>({
      id:cleanText(service.id,80),
      name:cleanText(service.publicBookingName||service.name,140,true),
      category:cleanText(service.category,80),
      description:cleanText(service.description,300),
      vehicle_class:cleanText(service.vehicleClass||'All',60),
      quote_required:service.quoteRequired===true,
      public_booking_enabled:service.publicBookingEnabled===true
    }));
  return {
    services,
    business_rules:{
      business_name:'Prime Auto Care',
      service_area:'Fulwadi, Surat, Gujarat',
      business_hours:'08:30 AM–07:30 PM (Asia/Kolkata)',
      brand_line:'Prime Care for a Perfect Shine',
      ppf_offered:false,
      private_customer_loyalty:'5 paid eligible washes + 1 free wash',
      taxi_commercial_loyalty_eligible:false,
      superbike_special_care:'Quote required; never provide an estimated or invented price',
      price_policy:'Do not quote a numeric price in AI replies. Vehicle/customer class and the exact currently approved rate must be confirmed by the Owner/team.',
      booking_url:'https://prime-auto-care-sigma.vercel.app/booking/'
    }
  };
}

async function listNewLeads(db: any, workspace: string) {
  const {data,error}=await db.from('marketing_leads')
    .select('id,name,phone,email,source,status,ai_summary,whatsapp_opt_in,whatsapp_opt_out_at')
    .eq('workspace_id',workspace).eq('status','New').is('ai_summary',null)
    .order('created_at',{ascending:true}).limit(20);
  if(error)throw new Error('New customer leads could not be loaded.');
  return data||[];
}

async function listDueFollowups(db: any, workspace: string) {
  const now=new Date().toISOString();
  const {data,error}=await db.from('marketing_leads')
    .select('id,name,phone,email,source,status,ai_summary,next_followup_at,whatsapp_opt_in,whatsapp_opt_out_at')
    .eq('workspace_id',workspace).eq('whatsapp_opt_in',true).is('whatsapp_opt_out_at',null)
    .lte('next_followup_at',now).in('status',['New','AI_Explained','Interested'])
    .order('next_followup_at',{ascending:true}).limit(100);
  if(error) throw new Error('Due follow-up leads could not be loaded.');
  return data||[];
}
async function listCompletedBookings(db: any, workspace: string) {
  const now=new Date();
  const start=new Date(now.getTime()-7*86400000).toISOString();
  const {data,error}=await db.from('pac_bookings')
    .select('id,booking_code,customer_name,customer_phone,vehicle_number,vehicle_type,service_type,booking_date,start_time,completed_at,status')
    .eq('workspace_id',workspace).eq('status','completed')
    .gte('completed_at',start).not('completed_at','is',null)
    .order('completed_at',{ascending:false}).limit(100);
  if(error) throw new Error('Completed bookings could not be loaded.');
  const bookings=data||[];
  if(!bookings.length) return [];
  const {data:leads, error:leadError}=await db.from('marketing_leads')
    .select('id,phone,whatsapp_opt_in,whatsapp_opt_out_at,status')
    .eq('workspace_id',workspace).eq('whatsapp_opt_in',true)
    .is('whatsapp_opt_out_at',null).limit(1000);
  if(leadError) throw new Error('Booking customer communication consent could not be checked.');
  const phoneDigits=(value:unknown)=>String(value||'').replace(/\D/g,'');
  const allowed=new Set((leads||[]).map((l:any)=>phoneDigits(l.phone)));
  return bookings.filter((b:any)=>allowed.has(phoneDigits(b.customer_phone)));
}
async function listApprovedDrafts(db: any, workspace: string) {
  const {data,error}=await db.from('marketing_leads')
    .select('id,name,phone,customer_id,ai_draft_text,ai_draft_version,whatsapp_opt_in,whatsapp_opt_out_at')
    .eq('workspace_id',workspace).eq('ai_draft_status','approved')
    .eq('whatsapp_opt_in',true).is('whatsapp_opt_out_at',null)
    .order('ai_draft_reviewed_at',{ascending:true}).limit(100);
  if(error) throw new Error('Owner-approved WhatsApp drafts could not be loaded.');
  const candidates=(data||[]).filter((lead:any)=>String(lead.ai_draft_text||'').trim().length>0);
  if(!candidates.length) return [];
  const keys=candidates.map((lead:any)=>'crm-approved-draft:'+lead.id+':'+Number(lead.ai_draft_version)+':whatsapp');
  const {data:jobs,error:jobsError}=await db.from('pac_communication_jobs')
    .select('idempotency_key').eq('workspace_id',workspace).in('idempotency_key',keys);
  if(jobsError) throw new Error('Existing communication jobs could not be checked for duplicate delivery.');
  const queued=new Set((jobs||[]).map((job:any)=>String(job.idempotency_key)));
  return candidates.filter((lead:any)=>!queued.has('crm-approved-draft:'+lead.id+':'+Number(lead.ai_draft_version)+':whatsapp'));
}

async function queueApprovedWhatsAppDraft(db: any, workspace: string, body: any) {
  const id=cleanText(body.lead_id,64,true);
  const version=Number(body.draft_version);
  if(!Number.isSafeInteger(version)||version<1) throw new Error('A valid approved draft version is required.');
  const {data:lead,error:leadError}=await db.from('marketing_leads')
    .select('id,name,phone,customer_id,ai_draft_text,ai_draft_status,ai_draft_version,whatsapp_opt_in,whatsapp_opt_out_at')
    .eq('workspace_id',workspace).eq('id',id).maybeSingle();
  if(leadError||!lead) throw new Error('The target marketing lead could not be loaded.');
  if(lead.ai_draft_status!=='approved'||Number(lead.ai_draft_version)!==version) {
    throw new Error('This exact AI draft version has not been approved by the Owner or has since changed.');
  }
  if(lead.whatsapp_opt_in!==true||lead.whatsapp_opt_out_at) {
    throw new Error('WhatsApp delivery is blocked because recorded customer opt-in is missing or has been withdrawn.');
  }
  const message=cleanText(lead.ai_draft_text,1200,true);
  const {data:settings,error:settingsError}=await db.from('pac_communication_settings')
    .select('whatsapp_phone_number_id,whatsapp_marketing_template,whatsapp_language')
    .eq('workspace_id',workspace).maybeSingle();
  if(settingsError||!settings?.whatsapp_phone_number_id||!settings?.whatsapp_marketing_template) {
    throw new Error('Owner-approved WhatsApp Cloud API phone number and approved template are not configured.');
  }
  if(!env('META_ACCESS_TOKEN')||!env('META_GRAPH_API_VERSION')) {
    throw new Error('The official Meta WhatsApp Cloud API credentials are not configured on the server.');
  }
  if(!env('PAC_WORKER_SECRET')||env('PAC_CRON_SETUP_COMPLETE')!=='true') {
    throw new Error('The secure server-side communication worker is not scheduled and ready.');
  }
  const phone=normalisePhone(lead.phone);
  const idempotencyKey='crm-approved-draft:'+id+':'+version+':whatsapp';
  const {data:queued,error:queueError}=await db.from('pac_communication_jobs').upsert({
    workspace_id:workspace,
    campaign_id:null,
    customer_id:lead.customer_id?String(lead.customer_id):null,
    channel:'whatsapp',
    purpose:'marketing',
    recipient_e164:phone,
    recipient_name:cleanText(lead.name,100)||'Customer',
    status:'queued',
    payload:{
      template_name:String(settings.whatsapp_marketing_template),
      language:String(settings.whatsapp_language||'en'),
      message,
      draft_version:version,
      marketing_lead_id:id,
      source:'marketing_crm_owner_approved_draft'
    },
    idempotency_key:idempotencyKey,
    max_attempts:5
  },{onConflict:'workspace_id,idempotency_key',ignoreDuplicates:true}).select('id');
  if(queueError) throw new Error('The approved WhatsApp message could not be queued safely.');
  const duplicate=!queued?.length;
  let jobId=queued?.[0]?.id||null;
  if(!jobId) {
    const {data:existing,error:existingError}=await db.from('pac_communication_jobs')
      .select('id,status').eq('workspace_id',workspace).eq('idempotency_key',idempotencyKey).maybeSingle();
    if(existingError||!existing?.id) throw new Error('The existing idempotent communication job could not be reconciled.');
    jobId=existing.id;
  }
  return {queued:!duplicate,duplicate,job_id:jobId,job_status:'queued',delivery:'official_meta_graph_worker',draft_version:version};
}

const allowedCampaignChannels = new Set([
  'instagram_feed','instagram_reel','instagram_story','facebook',
  'google_business_profile','website','owner_summary','research'
]);
async function saveCampaignDraft(db: any, workspace: string, body: any) {
  const channel=cleanText(body.channel,40,true);
  if(!allowedCampaignChannels.has(channel)) throw new Error('The campaign channel is not allowed.');
  const title=cleanText(body.title,180,true);
  const objective=cleanText(body.objective,500);
  const targetAudience=cleanText(body.target_audience,500);
  const content=cleanText(body.draft_content,12000,true);
  const mediaReferences=Array.isArray(body.media_references)
    ? body.media_references.slice(0,8).map((value:any)=>cleanText(value,1000)).filter((value:string)=>/^https:\/\//i.test(value))
    : [];
  const metadata=body.metadata&&typeof body.metadata==='object'&&!Array.isArray(body.metadata)?body.metadata:{};
  if(JSON.stringify(metadata).length>5000) throw new Error('Campaign metadata is too large.');
  const contentHash=await hashContent([channel,title,content].join('\n'));
  const {data:prior,error:priorError}=await db.from('marketing_campaigns')
    .select('id,title,channel,status,content_hash,created_at')
    .eq('workspace_id',workspace).eq('channel',channel).eq('content_hash',contentHash).maybeSingle();
  if(priorError) throw new Error('Existing campaign drafts could not be checked safely.');
  if(prior) return {campaign:prior,duplicate:true,requires_manual_publish:!['owner_summary','research'].includes(channel)};
  const requiresManualPublish=!['owner_summary','research'].includes(channel);
  const {data,error}=await db.from('marketing_campaigns').insert({
    workspace_id:workspace,title,channel,objective,target_audience:targetAudience,
    draft_content:content,media_references:mediaReferences,metadata,content_hash:contentHash,
    status:'awaiting_owner_approval',requires_manual_publish:requiresManualPublish,
    created_by_agent:cleanText(body.agent_name||'Prime Auto Care Local Agent',120)
  }).select('id,title,channel,status,content_hash,created_at,requires_manual_publish').single();
  if(error?.code==='23505') {
    const {data:duplicate,error:duplicateError}=await db.from('marketing_campaigns')
      .select('id,title,channel,status,content_hash,created_at,requires_manual_publish')
      .eq('workspace_id',workspace).eq('channel',channel).eq('content_hash',contentHash).maybeSingle();
    if(duplicateError||!duplicate) throw new Error('The duplicate campaign draft could not be reconciled.');
    return {campaign:duplicate,duplicate:true,requires_manual_publish:requiresManualPublish};
  }
  if(error||!data) throw new Error('The marketing campaign draft could not be saved.');
  await logEvent(db,workspace,'CAMPAIGN_DRAFTED','Owner approval draft created for '+channel+'.',null,data.id,{channel,content_hash:contentHash,status:'awaiting_owner_approval'});
  return {campaign:data,duplicate:false,requires_manual_publish:requiresManualPublish,published:false};
}

async function runOperation(db: any, workspace: string, body: any) {
  const op=cleanText(body.operation,50,true);
  if(op==='create_lead') return {lead:await createLead(db,workspace,body.lead||{})};
  if(op==='opt_out_whatsapp') {
    const phone=normalisePhone(body.phone);
    const now=new Date().toISOString();
    const {data,error}=await db.from('marketing_leads').update({
      whatsapp_opt_in:false,
      whatsapp_opt_out_at:now,
      next_followup_at:null,
      updated_at:now
    }).eq('workspace_id',workspace).eq('phone',phone)
      .select('id').maybeSingle();
    if(error) throw new Error('The WhatsApp opt-out could not be recorded.');
    if(!data?.id) return {opted_out:false,lead_found:false};
    await logEvent(db,workspace,'WHATSAPP_OPT_OUT','Customer requested WhatsApp opt-out.',data.id);
    return {opted_out:true,lead_found:true,lead_id:data.id};
  }
  if(op==='get_service_catalogue_for_ai') return await listAiServiceCatalogue(db,workspace);
  if(op==='save_campaign_draft') return await saveCampaignDraft(db,workspace,body.campaign||body);
  if(op==='list_new_leads') return {leads:await listNewLeads(db,workspace)};
  if(op==='find_lead_by_phone') {
    const lead=await findLeadByPhone(db,workspace,normalisePhone(body.phone));
    return {lead};
  }
  if(op==='list_due_followups') return {leads:await listDueFollowups(db,workspace)};
  if(op==='list_approved_drafts') return {leads:await listApprovedDrafts(db,workspace)};
  if(op==='queue_approved_whatsapp_draft') return await queueApprovedWhatsAppDraft(db,workspace,body);
  if(op==='list_completed_bookings') return {bookings:await listCompletedBookings(db,workspace),review_automation_approved:false,review_note:'Review sending remains disabled until Owner approval of the AI prompt / Google Review Center scope overlap.'};
  if(op==='update_lead') {
    const id=cleanText(body.lead_id,64,true);
    const {data:prior,error:priorError}=await db.from('marketing_leads')
      .select('ai_draft_status,ai_draft_text,ai_draft_version').eq('workspace_id',workspace).eq('id',id).maybeSingle();
    if(priorError||!prior) throw new Error('The target lead could not be checked before update.');
    const update:any={updated_at:new Date().toISOString()};
    if(body.status!==undefined) {
      if(!allowedStatuses.has(String(body.status))) throw new Error('The lead status is not allowed.');
      update.status=String(body.status);
    }
    if(body.ai_summary!==undefined) update.ai_summary=cleanText(body.ai_summary,3000);
    if(body.ai_draft_text!==undefined) update.ai_draft_text=cleanText(body.ai_draft_text,1200);
    if(body.ai_draft_status!==undefined) {
      const draftStatus=String(body.ai_draft_status);
      if(!['awaiting_approval','none'].includes(draftStatus)) throw new Error('The local runner cannot approve or reject an Owner AI draft.');
      update.ai_draft_status=draftStatus;
      if(draftStatus==='awaiting_approval') {
        const draftText=String(update.ai_draft_text??prior.ai_draft_text??'').trim();
        if(!draftText) throw new Error('An AI response draft is required before it can enter the Owner approval queue.');
        update.ai_draft_text=draftText;
        const isNewDraft=prior.ai_draft_status!=='awaiting_approval'||prior.ai_draft_text!==draftText;
        update.ai_draft_version=(Number(prior.ai_draft_version)||0)+(isNewDraft?1:0);
        if(isNewDraft) {
          update.ai_draft_created_at=new Date().toISOString();
          update.ai_draft_reviewed_at=null;
          update.ai_draft_reviewed_by=null;
          update.ai_draft_review_note=null;
        }
      }
    }
    if(body.last_contacted_at!==undefined) update.last_contacted_at=body.last_contacted_at?new Date(body.last_contacted_at).toISOString():null;
    if(body.next_followup_at!==undefined) update.next_followup_at=body.next_followup_at?new Date(body.next_followup_at).toISOString():null;
    const {data,error}=await db.from('marketing_leads').update(update)
      .eq('workspace_id',workspace).eq('id',id)
      .select('id,name,phone,status,ai_summary,ai_draft_text,ai_draft_status,ai_draft_version,ai_draft_created_at,next_followup_at,whatsapp_opt_in').single();
    if(error || !data) throw new Error('The requested lead update was not saved.');
    if(update.ai_draft_status==='awaiting_approval') {
      const draftVersion=Number(data.ai_draft_version)||0;
      const {data:existingDraftLog,error:existingDraftLogError}=await db.from('agent_activity_logs')
        .select('id').eq('workspace_id',workspace).eq('lead_id',id)
        .eq('action_type','CAMPAIGN_DRAFTED').contains('details',{draft_version:draftVersion}).limit(1);
      if(existingDraftLogError) throw new Error('The Owner draft activity could not be checked safely.');
      if(!existingDraftLog?.length) {
        const {error:logError}=await db.from('agent_activity_logs').insert({
          workspace_id:workspace,action_type:'CAMPAIGN_DRAFTED',actor_type:'local_agent',
          status:'awaiting_approval',lead_id:id,
          description:'AI customer response draft created and is awaiting Owner approval.',
          details:{draft_version:draftVersion}
        });
        if(logError&&logError.code!=='23505') throw new Error('The AI draft was saved but its Owner approval activity could not be recorded.');
      }
    }
    return {lead:data};
  }
  if(op==='runner_heartbeat') {
    await logEvent(db,workspace,'RUNNER_HEARTBEAT','Local Windows runner authenticated successfully.',null);
    return {heartbeat:true,workspace_id:workspace};
  }
  if(op==='log_activity') {
    const action=cleanText(body.action_type,40,true);
    const leadId=body.lead_id?cleanText(body.lead_id,64):null;
    await logEvent(db,workspace,action,body.description,leadId);
    return {logged:true};
  }
  throw new Error('The requested agent operation is not supported.');
}

Deno.serve(async req => {
  if(req.method==='OPTIONS') return new Response(null,{status:204});
  if(req.method!=='POST') return json({error:'Method not allowed.'},405);
  try {
    const supplied=req.headers.get('x-pac-agent-token')||'';
    if(!/^[a-f0-9]{64}$/i.test(supplied)) return json({error:'A valid paired local-runner token is required.'},403);
    const db=admin();
    const tokenHash=await hashRunnerToken(supplied);
    const now=new Date().toISOString();
    const {data:pair,error:pairError}=await db.from('pac_local_runner_pairs')
      .select('id,workspace_id')
      .eq('token_hash',tokenHash)
      .is('revoked_at',null)
      .gt('expires_at',now)
      .maybeSingle();
    if(pairError||!pair?.id||!pair?.workspace_id) return json({error:'The local PC pairing is invalid, expired or revoked.'},403);
    const {error:heartbeatError}=await db.from('pac_local_runner_pairs')
      .update({last_seen_at:now}).eq('id',pair.id).eq('workspace_id',pair.workspace_id);
    if(heartbeatError) return json({error:'The local PC pairing heartbeat could not be saved.'},503);
    const body=await req.json();
    const result=await runOperation(db,pair.workspace_id,body||{});
    return json({ok:true,...result});
  } catch(error) {
    return json({error:String((error as any)?.message||error||'Agent operation failed.')},400);
  }
});
