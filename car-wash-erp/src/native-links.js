import { Capacitor, registerPlugin } from '@capacitor/core';
import { AppLauncher } from '@capacitor/app-launcher';
import { Share } from '@capacitor/share';
import { FileSharer } from '@capgo/capacitor-file-sharer';

const WHATSAPP_BUSINESS_NUMBER='917777970261';
const WHATSAPP_BUSINESS_PACKAGE='com.whatsapp.w4b';
const WhatsAppBusiness=registerPlugin('WhatsAppBusiness');

function normalizeE164Phone(value) {
  let digits=String(value||'').trim().replace(/\D/g,'');
  if(digits.startsWith('00'))digits=digits.slice(2);
  if(digits.length===10&&/^[6-9]\d{9}$/.test(digits))digits='91'+digits;
  else if(digits.length===11&&digits.startsWith('0')&&/^[6-9]\d{9}$/.test(digits.slice(1)))digits='91'+digits.slice(1);
  if(digits.length<8||digits.length>15||!/^[1-9]\d+$/.test(digits))throw new Error('Enter a valid mobile number with country code, e.g. +91 or +971.');
  return digits;
}

async function openSms(phone, body) {
  const digits=normalizeE164Phone(phone),message=String(body||'').trim();
  if(!message)throw new Error('The SMS message is empty.');
  if(!Capacitor.isNativePlatform())throw new Error('The SIM-based SMS composer is available in the Android app only.');
  const result=await AppLauncher.openUrl({url:'smsto:+'+digits+'?body='+encodeURIComponent(message)});
  if(result?.completed===false)throw new Error('The SMS app could not be opened.');
  return result;
}

async function openWhatsApp(phone, body) {
  const digits=normalizeE164Phone(phone),message=String(body||'').trim();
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

async function saveOutstandingStatement(statement) {
  if (!Capacitor.isNativePlatform()) throw new Error('Native statement saving is available in the Android app only.');
  if (!statement || !Array.isArray(statement.rows) || !statement.rows.length) throw new Error('The outstanding statement has no bill rows.');
  const result = await WhatsAppBusiness.saveOutstandingStatement({ statement });
  if (!result?.saved || !result?.uri || !(Number(result.sizeBytes) > 500)) throw new Error('Android did not confirm a saved Outstanding PDF URI.');
  return result;
}

async function shareOutstandingStatement(statement) {
  if (!Capacitor.isNativePlatform()) throw new Error('Native WhatsApp statement sharing is available in the Android app only.');
  if (!statement || !Array.isArray(statement.rows) || !statement.rows.length) throw new Error('The outstanding statement has no bill rows.');
  const result = await WhatsAppBusiness.shareOutstandingStatement({ statement });
  if (!result?.completed || !result?.attachment || !result?.uri || !(Number(result.sizeBytes) > 500)) throw new Error('Android did not confirm the Outstanding PDF attachment handoff.');
  if (String(result.destination || '') !== normalizeE164Phone(statement.phone)) throw new Error('Android returned a different customer destination.');
  return result;
}

async function createInvoicePdfAndShare(payload) {
  if (!Capacitor.isNativePlatform()) throw new Error('Native invoice PDF generation is available in the Android app only.');
  if (!payload || !payload.invoice || !payload.customer || !payload.business) throw new Error('The invoice PDF data is incomplete.');
  const normalizedPhone = normalizeE164Phone(payload.phone);
  const normalizedPayload = { ...payload, phone: normalizedPhone };
  const result = await WhatsAppBusiness.createInvoicePdfAndShare(normalizedPayload);
  if (!result?.completed || !result?.attachment || !(Number(result.sizeBytes) > 500)) {
    throw new Error('Android did not confirm the invoice PDF attachment handoff.');
  }
  if (result.saved && !result.savedUri) throw new Error('Android marked the invoice PDF as saved but returned no saved Downloads URI.');
  if (String(result.destination || '') !== normalizedPhone) throw new Error('Android returned a different invoice customer destination.');
  return result;
}

async function shareWhatsAppFile(phone, body, file={}) {
  const digits=normalizeE164Phone(phone),message=String(body||'').trim();
  if(!message)throw new Error('The WhatsApp message is empty.');
  const filename=String(file.filename||'Prime-Auto-Care-Statement.pdf');
  const contentType=String(file.contentType||'application/pdf');
  const base64Data=String(file.base64Data||'');
  if(!/^application\/pdf$/i.test(contentType))throw new Error('Only PDF attachments are supported by this WhatsApp sharing action.');
  if(!/^data:application\/pdf;base64,[A-Za-z0-9+/=\r\n]+$/i.test(base64Data))throw new Error('The PDF attachment data is missing or invalid.');

  if(Capacitor.isNativePlatform()){
    // For debt/outstanding statements use the Android chooser every time.
    // This avoids silently relying on WhatsApp's undocumented "jid" extra.
    // The chooser receives the real PDF bytes plus EXTRA_TEXT caption; the
    // Owner selects WhatsApp Business and the intended customer explicitly.
    if(file.forceShareSheet===true){
      await FileSharer.share({
        filename,
        contentType,
        base64Data,
        title:'Prime Auto Care customer statement',
        text:message,
        android:{chooserTitle:'Share Prime Auto Care outstanding PDF'}
      });
      return {completed:true,destination:digits,attachment:true,fallback:'android-share-sheet'};
    }
    try{
      const result=await WhatsAppBusiness.shareFile({phone:digits,message,filename,contentType,base64Data});
      if(!result?.completed)throw new Error('WhatsApp Business did not confirm the customer PDF handoff.');
      if(String(result.destination||'')!==digits)throw new Error('WhatsApp Business returned a different recipient than the saved customer number.');
      return result;
    }catch(directError){
      const directDetail=String(directError?.message||directError||'Direct WhatsApp Business PDF share failed');
      // Keep a usable recovery route if WhatsApp Business rejects the targeted
      // JID/URI intent. The chooser preserves the PDF and caption, but the
      // Owner must select WhatsApp Business and the correct customer manually.
      try{
        if(typeof FileSharer?.share!=='function')throw new Error('The Android file-share fallback is unavailable.');
        await FileSharer.share({
          filename,
          contentType,
          base64Data,
          title:'Prime Auto Care customer statement',
          text:message,
          android:{chooserTitle:'Share Prime Auto Care outstanding PDF'}
        });
        return {completed:true,destination:digits,attachment:true,fallback:'android-share-sheet',directError};
      }catch(fallbackError){
        throw new Error('Direct WhatsApp Business PDF hand-off failed: '+directDetail+'. Android share-sheet fallback also failed: '+String(fallbackError?.message||fallbackError||'unknown error'));
      }
    }
  }
  // On web, first download the statement through the plugin's browser
  // implementation, then open the exact customer chat with the caption.
  // Browsers cannot attach a local file to a wa.me URL automatically.
  let downloadStarted=false,downloadError='';
  try{
    await FileSharer.share({filename,contentType,base64Data,title:'Prime Auto Care customer statement',text:message});
    downloadStarted=true;
  }catch(error){
    downloadError=String(error?.message||error||'Browser PDF download failed');
    console.error('Outstanding PDF browser download failed:',error);
  }
  await openWhatsApp(digits,message+(downloadStarted?' The PDF has been downloaded; please attach it from Downloads before sending.':' The PDF could not be downloaded automatically. Please use Download outstanding PDF, then attach it before sending.'));
  return {completed:true,web:true,attachmentRequiresManualSelection:true,downloadStarted,downloadError,destination:digits};
}
async function openExternalUrl(value) {
  const raw=String(value||'').trim();
  let target='';
  if(/^https:\/\//i.test(raw)){
    const parsed=new URL(raw);
    if(parsed.protocol!=='https:')throw new Error('Only secure HTTPS links can be opened.');
    target=parsed.href;
  }else if(/^tel:/i.test(raw)){
    if(!/^tel:\+?[0-9]{7,16}$/i.test(raw))throw new Error('The telephone number is invalid.');
    target=raw;
  }else if(/^mailto:/i.test(raw)){
    if(!/^mailto:[^@\s?]+@[^@\s?]+\.[^@\s?]+(?:\?subject=[^\r\n]*)?$/i.test(raw))throw new Error('The email address is invalid.');
    target=raw;
  }else{
    throw new Error('Only secure HTTPS, telephone and email links can be opened.');
  }
  if(Capacitor.isNativePlatform()){
    const result=await AppLauncher.openUrl({url:target});
    if(result?.completed===false)throw new Error('The external app could not be opened.');
    return result;
  }
  const opened=window.open(target,'_blank','noopener,noreferrer');
  if(!opened)window.location.href=target;
  return {completed:true};
}

async function shareText(title, body, dialogTitle) {
  const message=String(body||'').trim();
  if(!message)throw new Error('The offer message is empty.');
  if(!Capacitor.isNativePlatform())throw new Error('Native text sharing is available in the Android app only.');
  return Share.share({title:String(title||'Prime Auto Care'),text:message,dialogTitle:String(dialogTitle||title||'Share')});
}

window.PrimeAutoCareLinks={isNativePlatform:()=>Capacitor.isNativePlatform(),openSms,openWhatsApp,shareWhatsAppFile,saveOutstandingStatement,shareOutstandingStatement,createInvoicePdfAndShare,openExternalUrl,shareText,getWhatsAppBusinessNumber:()=>WHATSAPP_BUSINESS_NUMBER};
