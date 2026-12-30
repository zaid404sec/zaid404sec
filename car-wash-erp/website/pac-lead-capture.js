/* Prime Auto Care browser-side lead capture. No service-role credentials are shipped. */
(function(root){
  'use strict';
  const SOURCES=new Set(['Vercel_Main','Vercel_Booking']);
  const doc=root.document||(typeof document!=='undefined'?document:{});
  let turnstileLoad=null;
  const ids=new WeakMap();

  function clean(value,max){return String(value==null?'':value).trim().slice(0,max)}
  function phone(value){
    let digits=String(value||'').replace(/\D/g,'');
    if(digits.startsWith('00'))digits=digits.slice(2);
    if(digits.length===10&&/^[6-9]/.test(digits))digits='91'+digits;
    else if(digits.length===11&&digits.startsWith('0'))digits='91'+digits.slice(1);
    if(digits.length<8||digits.length>15||!/^[1-9]\d+$/.test(digits))throw new Error('Enter a valid international phone number.');
    return '+'+digits;
  }
  function siteKey(){
    const meta=typeof doc.querySelector==='function'?doc.querySelector('meta[name="pac-turnstile-site-key"]'):null;
    return clean(meta?.content||root.PAC_TURNSTILE_SITE_KEY||'',200);
  }
  function endpoint(){
    const meta=typeof doc.querySelector==='function'?doc.querySelector('meta[name="pac-supabase-url"]'):null;
    const base=clean(meta?.content||root.PAC_SUPABASE_URL||'',200).replace(/\/+$/,'');
    if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(base))return '';
    return base+'/functions/v1/lead-capture';
  }
  function setStatus(form,message,error=false){
    const element=form?.querySelector('[data-pac-lead-status]');
    if(element){element.textContent=message;element.dataset.state=error?'error':'info'}
  }
  function loadTurnstile(){
    if(root.turnstile?.render)return Promise.resolve(root.turnstile);
    if(turnstileLoad)return turnstileLoad;
    turnstileLoad=new Promise((resolve,reject)=>{
      const existing=doc.querySelector('script[data-pac-turnstile-loader]');
      const script=existing||doc.createElement('script');
      const timeout=setTimeout(()=>reject(new Error('Cloudflare Turnstile did not finish loading.')),15000);
      script.addEventListener('load',()=>{clearTimeout(timeout);if(root.turnstile?.render)resolve(root.turnstile);else reject(new Error('Cloudflare Turnstile is unavailable.'))},{once:true});
      script.addEventListener('error',()=>{clearTimeout(timeout);reject(new Error('Cloudflare Turnstile could not be loaded.'))},{once:true});
      if(!existing){script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;script.defer=true;script.dataset.pacTurnstileLoader='true';doc.head.appendChild(script)}
    });
    return turnstileLoad;
  }
  async function mount(){
    const key=siteKey();
    const forms=[...doc.querySelectorAll('form[data-pac-lead-form]')];
    if(!forms.length)return;
    if(!key){forms.forEach(form=>setStatus(form,'Secure CRM lead capture is waiting for the Cloudflare Turnstile public site key. Your existing WhatsApp/booking flow remains available.'));return}
    try{
      const api=await loadTurnstile();
      for(const form of forms){
        const host=form.querySelector('[data-pac-turnstile-host]');
        if(!host||ids.has(form))continue;
        const id=api.render(host,{sitekey:key,theme:'light',size:'flexible',
          callback:()=>setStatus(form,'Secure enquiry verification completed.'),
          'expired-callback':()=>setStatus(form,'Please complete the security check again.',true),
          'error-callback':()=>setStatus(form,'Security verification is unavailable. Please use the existing WhatsApp or booking option.',true)
        });
        ids.set(form,id);
      }
    }catch(error){forms.forEach(form=>setStatus(form,error?.message||'Secure lead verification is unavailable.',true))}
  }
  function tokenFor(form){
    const id=ids.get(form);
    if(id!==undefined&&root.turnstile?.getResponse)return clean(root.turnstile.getResponse(id),2048);
    const field=form?.querySelector('input[name="cf-turnstile-response"]');
    return clean(field?.value||'',2048);
  }
  async function captureLead(input){
    const value=input||{},form=value.form||null,source=clean(value.source||'Vercel_Main',40);
    if(!SOURCES.has(source))throw new Error('This browser lead source is not enabled.');
    const token=clean(value.turnstileToken||tokenFor(form),2048);
    if(!token)throw new Error('Secure lead capture is not enabled until the Turnstile site key is configured and verified.');
    const endpointUrl=endpoint();
    if(!endpointUrl)throw new Error('Secure CRM lead capture is waiting for the environment-specific Supabase URL.');
    const name=clean(value.name,120),mobile=phone(value.phone),email=clean(value.email,254);
    if(!name)throw new Error('Please enter your name.');
    if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error('Please enter a valid email address.');
    const optIn=value.whatsappOptIn===true;
    const honeypot=clean(value.honeypot||form?.querySelector('input[name="website"]')?.value||'',200);
    const sourceReference=clean(value.sourceReference||value.bookingReference||'',120);
    const landingPage=clean(value.landingPage||(root.location&&root.location.href)||'',500);
    try{
      const response=await fetch(endpointUrl,{method:'POST',mode:'cors',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({
        name,phone:mobile,email,source,source_reference:sourceReference||null,landing_page:landingPage||null,
        honeypot,turnstile_token:token,whatsapp_opt_in:optIn,
        whatsapp_opt_in_source:optIn?source:null
      })});
      const result=await response.json().catch(()=>({}));
      if(!response.ok||result.ok!==true)throw new Error(result.error||'The enquiry could not be saved to the CRM.');
      setStatus(form,'Enquiry saved to Prime Auto Care CRM.');
      return {ok:true,leadId:String(result.lead_id||''),status:String(result.status||'New'),duplicate:result.duplicate===true};
    }finally{
      const id=ids.get(form);
      if(id!==undefined&&root.turnstile?.reset){try{root.turnstile.reset(id)}catch{}}
    }
  }
  async function captureBookingAfterSuccess(booking,details){
    const value=booking||{},input=details||{};
    if(!value.booking_id&&!value.id&&!value.booking_code)throw new Error('A successfully received booking request reference is required before lead capture.');
    return captureLead({form:input.form,name:input.name||value.customer_name,phone:input.phone||value.customer_phone,email:input.email||'',source:'Vercel_Booking',sourceReference:value.booking_id||value.id||value.booking_code,landingPage:root.location&&root.location.href,honeypot:input.honeypot,whatsappOptIn:input.whatsappOptIn===true});
  }
  const api={captureLead,captureBookingAfterSuccess,mount};
  root.PrimeAutoCareLeadCapture=api;
  if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',()=>void mount(),{once:true});
  else void mount();
})(window);
