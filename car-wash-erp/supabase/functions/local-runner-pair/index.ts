import { createClient } from 'npm:@supabase/supabase-js@2.49.1';

function env(name: string) { return Deno.env.get(name)?.trim() || ''; }
function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type':'application/json',
      'Cache-Control':'no-store',
      'Access-Control-Allow-Origin':'*',
      'Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info',
      'Access-Control-Allow-Methods':'POST, OPTIONS'
    }
  });
}
function admin() {
  const url=env('SUPABASE_URL'), key=env('SUPABASE_SERVICE_ROLE_KEY');
  if(!url||!key) throw new Error('The secure server configuration is incomplete.');
  return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
}
async function digest(value:string) {
  const bytes=new TextEncoder().encode(value);
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  return [...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('');
}
function newToken() {
  const bytes=crypto.getRandomValues(new Uint8Array(32));
  return [...bytes].map(x=>x.toString(16).padStart(2,'0')).join('');
}
function cleanLabel(value:unknown) {
  const label=String(value||'Prime Auto Care Windows PC').trim().slice(0,120);
  if(!label) throw new Error('A PC label is required.');
  return label;
}

Deno.serve(async req=>{
  if(req.method==='OPTIONS') return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS'}});
  if(req.method!=='POST') return json({error:'Method not allowed.'},405);
  try {
    const authorization=req.headers.get('Authorization')||'';
    const jwt=authorization.replace(/^Bearer\\s+/i,'').trim();
    if(!jwt) return json({error:'Owner sign-in is required.'},401);
    const url=env('SUPABASE_URL'), anon=env('SUPABASE_ANON_KEY');
    if(!url||!anon) throw new Error('The Supabase authentication configuration is incomplete.');
    const authClient=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data:authData,error:authError}=await authClient.auth.getUser(jwt);
    if(authError||!authData?.user) return json({error:'The Owner session is invalid or expired.'},401);
    const db=admin();
    const {data:workspace,error:workspaceError}=await db.from('washdesk_workspaces')
      .select('id,owner_auth_user_id').eq('singleton_key',true).single();
    if(workspaceError||!workspace?.id||workspace.owner_auth_user_id!==authData.user.id)
      return json({error:'Only the registered Prime Auto Care Owner can pair a local PC.'},403);
    const {data:membership,error:membershipError}=await db.from('washdesk_workspace_members')
      .select('role').eq('workspace_id',workspace.id).eq('auth_user_id',authData.user.id).maybeSingle();
    if(membershipError||membership?.role!=='owner')
      return json({error:'Owner workspace membership could not be verified.'},403);

    const body=await req.json().catch(()=>({}));
    const operation=String(body?.operation||'status');
    const now=new Date().toISOString();
    if(operation==='create') {
      const token=newToken();
      const tokenHash=await digest(token);
      const expiresAt=new Date(Date.now()+90*86400000).toISOString();
      const {error:revokeError}=await db.from('pac_local_runner_pairs')
        .update({revoked_at:now}).eq('workspace_id',workspace.id).is('revoked_at',null);
      if(revokeError) throw new Error('Existing local PC pairing could not be rotated safely.');
      const {data:pair,error:insertError}=await db.from('pac_local_runner_pairs')
        .insert({workspace_id:workspace.id,token_hash:tokenHash,device_label:cleanLabel(body.device_label),created_by:authData.user.id,expires_at:expiresAt})
        .select('id,device_label,created_at,expires_at').single();
      if(insertError||!pair) throw new Error('The one-time PC pairing could not be created.');
      return json({ok:true,paired:false,token,token_shown_once:true,pair});
    }
    if(operation==='revoke') {
      const pairId=String(body?.pair_id||'').trim();
      if(!pairId) return json({error:'Select the local PC pairing to revoke.'},400);
      const {data:pair,error}=await db.from('pac_local_runner_pairs')
        .update({revoked_at:now}).eq('workspace_id',workspace.id).eq('id',pairId).is('revoked_at',null)
        .select('id,device_label,revoked_at').maybeSingle();
      if(error) throw new Error('The selected PC pairing could not be revoked.');
      return json({ok:true,revoked:Boolean(pair),pair});
    }
    if(operation==='status') {
      const {data:pair,error}=await db.from('pac_local_runner_pairs')
        .select('id,device_label,created_at,expires_at,last_seen_at,revoked_at')
        .eq('workspace_id',workspace.id).is('revoked_at',null).gt('expires_at',now)
        .order('created_at',{ascending:false}).limit(1).maybeSingle();
      if(error) throw new Error('The local PC pairing status could not be loaded.');
      return json({ok:true,paired:Boolean(pair),pair:pair||null});
    }
    return json({error:'Unsupported pairing operation.'},400);
  } catch(error) {
    return json({error:String((error as any)?.message||error||'Local PC pairing failed.')},400);
  }
});
