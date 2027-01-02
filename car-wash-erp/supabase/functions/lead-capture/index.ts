import { createClient } from 'npm:@supabase/supabase-js@2.49.1';

const allowedOrigins=new Set([
  // The only currently verified public production origin. Do not allow arbitrary
  // Vercel preview hosts; add a preview origin only after a specific deployment
  // has been reviewed and approved.
  'https://prime-auto-care-sigma.vercel.app'
]);
function env(name:string){return Deno.env.get(name)?.trim()||''}
function headers(req:Request){
  const origin=req.headers.get('Origin')||'';
  return {
    'Access-Control-Allow-Origin':allowedOrigins.has(origin)?origin:'null',
    'Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods':'POST, OPTIONS',
    'Vary':'Origin'
  };
}
function json(req:Request,body:unknown,status=200){
  return new Response(JSON.stringify(body),{status,headers:{...headers(req),'Content-Type':'application/json','Cache-Control':'no-store'}});
}
function clean(value:unknown,max:number,required=false){
  const text=String(value??'').trim();
  if(required&&!text) throw new Error('Please provide the required contact details.');
  return text.slice(0,max);
}
function phone(value:unknown){
  let digits=String(value||'').replace(/\D/g,'');
  if(digits.startsWith('00'))digits=digits.slice(2);
  if(digits.length===10&&/^[6-9]\d{9}$/.test(digits))digits='91'+digits;
  else if(digits.length===11&&digits.startsWith('0')&&/^[6-9]\d{9}$/.test(digits.slice(1)))digits='91'+digits.slice(1);
  if(digits.length<8||digits.length>15||!/^[1-9]\d+$/.test(digits))throw new Error('Enter a valid international phone number.');
  return '+'+digits;
}
async function verifyTurnstile(token:string,ip:string){
  const secret=env('TURNSTILE_SECRET_KEY');
  if(!secret)throw new Error('Lead capture is not enabled yet: configure the Cloudflare Turnstile secret in the Edge Function environment.');
  if(!token)throw new Error('Complete the website anti-spam verification and submit again.');
  const form=new URLSearchParams({secret,response:token});
  if(ip)form.set('remoteip',ip);
  const response=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:form});
  const result=await response.json().catch(()=>({}));
  if(!response.ok||result.success!==true)throw new Error('Website anti-spam verification failed. Please retry.');
}
const allowedSources=new Set(['Vercel_Main','Vercel_Booking']);
// Instagram_DM and Local_Scraper are accepted only through the secret-authenticated
// agent-webhook; never let an untrusted browser spoof an integration source.
// This per-isolate bucket is a best-effort burst guard, not a distributed rate limiter;
// Turnstile remains mandatory and upstream edge/WAF limits are still recommended.
const burst=new Map<string,{count:number,until:number}>();
const MAX_RATE_LIMIT_BUCKETS=5000;
let lastBucketPrune=0;
function rateLimit(ip:string){
  const now=Date.now();
  if(now-lastBucketPrune>30000||burst.size>=MAX_RATE_LIMIT_BUCKETS-100){
    for(const [key,bucket] of burst.entries()) if(bucket.until<=now) burst.delete(key);
    lastBucketPrune=now;
  }
  const key=ip||'unknown',old=burst.get(key);
  if(!old||old.until<=now){
    if(burst.size>=MAX_RATE_LIMIT_BUCKETS) throw new Error('Website enquiries are temporarily busy. Please try again shortly.');
    burst.set(key,{count:1,until:now+60000});
    return;
  }
  old.count++;
  if(old.count>12)throw new Error('Too many enquiries from this connection. Please try again shortly.');
}
function serviceRoleClient(){
  const url=env('SUPABASE_URL'),key=env('SUPABASE_SERVICE_ROLE_KEY');
  if(!url||!key)throw new Error('Lead capture backend is not configured.');
  return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
}
Deno.serve(async req=>{
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:headers(req)});
  if(req.method!=='POST')return json(req,{error:'Method not allowed.'},405);
  const origin=req.headers.get('Origin')||'';
  if(!allowedOrigins.has(origin))return json(req,{error:'Website origin is not allowed.'},403);
  try{
    const ip=req.headers.get('cf-connecting-ip')||req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()||'unknown';
    rateLimit(ip);
    const body=await req.json();
    // Silent honeypot drop: bots receive a normal-looking success without creating a lead.
    if(clean(body.website||body.honeypot,200)) return json(req,{ok:true,lead_id:'',status:'ignored',duplicate:true},200);
    await verifyTurnstile(clean(body.turnstile_token,2048,true),ip);
    const name=clean(body.name,120,true),mobile=phone(body.phone),email=clean(body.email,254);
    if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error('The email address is invalid.');
    const source=clean(body.source,40,true);
    if(!allowedSources.has(source))throw new Error('The enquiry source is not allowed.');
    const sourceReference=clean(body.source_reference||body.campaign_id||body.booking_reference,120);
    const landingPage=clean(body.landing_page||body.page_url||origin,500);
    const db=serviceRoleClient();
    const {data:workspace,error:workspaceError}=await db.from('washdesk_workspaces')
      .select('id').eq('singleton_key',true).single();
    if(workspaceError||!workspace?.id)throw new Error('The Prime Auto Care workspace is unavailable.');
    const optIn=body.whatsapp_opt_in===true;
    const now=new Date().toISOString();
    const baseRecord:Record<string,unknown>={name,phone:mobile,source,source_reference:sourceReference||null,landing_page:landingPage||null,updated_at:now};
    if(email)baseRecord.email=email;
    if(optIn){
      baseRecord.whatsapp_opt_in=true;
      baseRecord.whatsapp_opt_in_at=now;
      baseRecord.whatsapp_opt_in_source=clean(body.whatsapp_opt_in_source||source,80);
      baseRecord.whatsapp_opt_out_at=null;
    }
    let lead:any=null,created=false;
    const {data:existing,error:lookupError}=await db.from('marketing_leads')
      .select('id,status,whatsapp_opt_in,whatsapp_opt_out_at').eq('workspace_id',workspace.id).eq('phone',mobile).maybeSingle();
    if(lookupError)throw new Error('The existing customer lead could not be checked safely.');
    if(existing){
      const {data,error}=await db.from('marketing_leads').update(baseRecord)
        .eq('workspace_id',workspace.id).eq('id',existing.id).select('id,status').single();
      if(error||!data)throw new Error('The existing customer enquiry could not be updated.');
      lead=data;
    }else{
      const insertRecord={workspace_id:workspace.id,...baseRecord,status:'New',ai_summary:null,
        whatsapp_opt_in:optIn,whatsapp_opt_in_at:optIn?now:null,
        whatsapp_opt_in_source:optIn?clean(body.whatsapp_opt_in_source||source,80):null};
      let inserted=await db.from('marketing_leads').insert(insertRecord).select('id,status').single();
      if(inserted.error?.code==='23505'){
        // A concurrent website submit won the unique (workspace_id,phone)
        // race. Update that canonical row rather than creating a second lead.
        const {data:raceWinner,error:raceLookupError}=await db.from('marketing_leads')
          .select('id,status').eq('workspace_id',workspace.id).eq('phone',mobile).maybeSingle();
        if(raceLookupError||!raceWinner)throw new Error('The concurrent customer enquiry could not be reconciled safely.');
        inserted=await db.from('marketing_leads').update(baseRecord)
          .eq('workspace_id',workspace.id).eq('id',raceWinner.id).select('id,status').single();
      }else created=true;
      if(inserted.error||!inserted.data)throw new Error('The enquiry could not be saved. Please use the existing booking or WhatsApp option.');
      lead=inserted.data;
    }
    if(created){
      const {error:logError}=await db.from('agent_activity_logs').insert({
        workspace_id:workspace.id,action_type:'LEAD_CREATED',lead_id:lead.id,
        description:'New website enquiry received from '+source+'.'
      });
      if(logError)console.warn('Lead saved; activity log write failed:',logError.message);
    }
    return json(req,{ok:true,lead_id:lead.id,status:lead.status,duplicate:!created},created?201:200);
  }catch(error){
    return json(req,{error:String((error as any)?.message||error||'Lead capture failed.')},400);
  }
});
