import { Capacitor, registerPlugin } from '@capacitor/core';
import { AppLauncher } from '@capacitor/app-launcher';
import { Share } from '@capacitor/share';
import { FileSharer } from '@capgo/capacitor-file-sharer';

const WHATSAPP_BUSINESS_NUMBER='917777970261';
const WHATSAPP_BUSINESS_PACKAGE='com.whatsapp.w4b';
const WhatsAppBusiness=registerPlugin('WhatsAppBusiness');

function normalizeIndianMobile(value) {
  let digits=String(value||'').replace(/\D/g,'');
  if(digits.length===10)digits='91'+digits;
  else if(digits.length===11&&digits.startsWith('0'))digits='91'+digits.slice(1);
  if(digits.length<11||digits.length>15)throw new Error('Enter a valid customer mobile number including country code.');
  return digits;
}

async function openSms(phone, body) {
  const digits=normalizeIndianMobile(phone),message=String(body||'').trim();
  if(!message)throw new Error('The SMS message is empty.');
  if(!Capacitor.isNativePlatform())throw new Error('The SIM-based SMS composer is available in the Android app only.');
  const result=await AppLauncher.openUrl({url:'smsto:+'+digits+'?body='+encodeURIComponent(message)});
  if(result?.completed===false)throw new Error('The SMS app could not be opened.');
  return result;
}

async function openWhatsApp(phone, body) {
  const digits=normalizeIndianMobile(phone),message=String(body||'').trim();
  if(!message)throw new Error('The WhatsApp message is empty.');
  if(Capacitor.isNativePlatform()){
    try{
      const result=await WhatsAppBusiness.openChat({phone:digits,message});
      if(!result?.completed)throw new Error('Android did not confirm that WhatsApp Business opened.');
      return result;
    }catch(error){
      const directDetail=String(error?.message||error||'Native WhatsApp bridge unavailable');
      try{
        const fallback=await AppLauncher.openUrl({url:'https://wa.me/'+digits+'?text='+encodeURIComponent(message)});
        if(fallback?.completed===false)throw new Error('Android did not open the customer chat link.');
        return {completed:true,fallback:'wa.me-app-link',destination:digits};
      }catch(fallbackError){
        throw new Error('Direct WhatsApp Business opening failed for customer '+digits+'. The secure customer chat-link fallback also failed. Check WhatsApp Business installation and the Prime Auto Care sender account. Direct error: '+directDetail+'; fallback error: '+String(fallbackError?.message||fallbackError||'unknown'));
      }
    }
  }
  const url='https://wa.me/'+digits+'?text='+encodeURIComponent(message);
  const opened=window.open(url,'_blank','noopener,noreferrer');
  if(!opened)window.location.href=url;
  return {completed:true,web:true};
}

async function shareWhatsAppFile(phone, body, file={}) {
  const digits=normalizeIndianMobile(phone),message=String(body||'').trim();
  if(!message)throw new Error('The WhatsApp message is empty.');
  const filename=String(file.filename||'Prime-Auto-Care-Statement.pdf').trim();
  const contentType=String(file.contentType||'application/pdf');
  const base64Data=String(file.base64Data||'');
  if(!filename||!/^application\/pdf$/i.test(contentType))throw new Error('A valid PDF filename and application/pdf content type are required.');
  if(!/^data:application\/pdf;base64,[A-Za-z0-9+/=\r\n]+$/i.test(base64Data))throw new Error('The PDF attachment data is missing or invalid.');

  const withTimeout=(operation,ms,label)=>{
    let timer;
    const promise=typeof operation==='function'?Promise.resolve().then(operation):Promise.resolve(operation);
    return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(label)),ms)})]).finally(()=>clearTimeout(timer));
  };

  if(Capacitor.isNativePlatform()){
    // Use the documented Android file chooser for every PDF, not an
    // undocumented WhatsApp JID extra. The same action supplies both the
    // PDF bytes and EXTRA_TEXT caption to the receiving app.
    try{
      await withTimeout(
        ()=>FileSharer.share({
          filename,
          contentType,
          base64Data,
          title:'Prime Auto Care · '+filename,
          subject:'Prime Auto Care customer invoice / statement',
          text:message,
          android:{chooserTitle:'Share PDF · Prime Auto Care'}
        }),
        20000,
        'Android share sheet did not respond within 20 seconds.'
      );
      return {completed:true,native:true,attachment:true,destination:digits,strategy:'capacitor-file-sharer-share-sheet'};
    }catch(shareError){
      const directDetail=String(shareError?.message||shareError||'Android PDF share sheet failed');
      // Recovery: preserve the PDF by saving it first, then open the intended
      // customer chat with the complete caption so the Owner can attach it.
      try{
        const saved=await withTimeout(
          ()=>FileSharer.save({
            filename,
            contentType,
            base64Data,
            android:{saveDirectory:'downloads',relativePath:'Download/Prime Auto Care/Shared PDFs'}
          }),
          18000,
          'Android Downloads fallback did not respond within 18 seconds.'
        );
        const uri=String(saved?.uri||'').trim();
        if(!uri)throw new Error('Android did not return the saved PDF location.');
        await withTimeout(()=>openWhatsApp(digits,message+' The PDF is saved in Downloads / Prime Auto Care / Shared PDFs. Please attach it before sending.'),15000,'WhatsApp customer chat did not open within 15 seconds.');
        return {completed:true,native:true,attachment:false,destination:digits,fallback:'saved-and-chat',uri,directError:directDetail};
      }catch(fallbackError){
        throw new Error('PDF share failed: '+directDetail+'. Save-and-chat fallback failed: '+String(fallbackError?.message||fallbackError||'unknown error'));
      }
    }
  }

  // Browser/PWA cannot attach a local file to a wa.me URL. Save/download the
  // PDF first, then open the customer chat with the matching payment caption.
  let savedResult;
  try{
    savedResult=await withTimeout(
      ()=>FileSharer.save({filename,contentType,base64Data}),
      20000,
      'Browser PDF download did not complete within 20 seconds.'
    );
  }catch(error){
    throw new Error('The PDF could not be downloaded by the browser: '+String(error?.message||error));
  }
  await openWhatsApp(digits,message+' The PDF is downloaded. Please attach '+filename+' from Downloads before sending.');
  return {completed:true,web:true,attachmentRequiresManualSelection:true,destination:digits,downloadUri:String(savedResult?.uri||'')};
}
async function openExternalUrl(value) {
  const parsed=new URL(String(value||''));
  if(parsed.protocol!=='https:')throw new Error('Only secure HTTPS links can be opened.');
  if(Capacitor.isNativePlatform()){
    const result=await AppLauncher.openUrl({url:parsed.href});
    if(result?.completed===false)throw new Error('The external link could not be opened.');
    return result;
  }
  const opened=window.open(parsed.href,'_blank','noopener,noreferrer');
  if(!opened)window.location.href=parsed.href;
  return {completed:true};
}

async function shareText(title, body, dialogTitle) {
  const message=String(body||'').trim();
  if(!message)throw new Error('The offer message is empty.');
  if(!Capacitor.isNativePlatform())throw new Error('Native text sharing is available in the Android app only.');
  return Share.share({title:String(title||'Prime Auto Care'),text:message,dialogTitle:String(dialogTitle||title||'Share')});
}

window.PrimeAutoCareLinks={openSms,openWhatsApp,shareWhatsAppFile,openExternalUrl,shareText,getWhatsAppBusinessNumber:()=>WHATSAPP_BUSINESS_NUMBER};
