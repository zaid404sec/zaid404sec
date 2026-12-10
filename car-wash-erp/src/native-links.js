import { Capacitor, registerPlugin } from '@capacitor/core';
import { AppLauncher } from '@capacitor/app-launcher';
import { Share } from '@capacitor/share';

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
      throw new Error('Could not open WhatsApp Business for customer '+digits+'. Check that WhatsApp Business is installed and signed in with the Prime Auto Care sender account +91 77779 70261. No message was sent. '+(error?.message||''));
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
  const filename=String(file.filename||'Prime-Auto-Care-Statement.pdf');
  const contentType=String(file.contentType||'application/pdf');
  const base64Data=String(file.base64Data||'');
  if(!/^application\/pdf$/i.test(contentType))throw new Error('Only PDF attachments are supported by this WhatsApp sharing action.');
  if(!/^data:application\/pdf;base64,[A-Za-z0-9+/=\r\n]+$/i.test(base64Data))throw new Error('The PDF attachment data is missing or invalid.');
  if(Capacitor.isNativePlatform()){
    try{
      const result=await WhatsAppBusiness.shareFile({phone:digits,message,filename,contentType,base64Data});
      if(!result?.completed)throw new Error('Android did not confirm that WhatsApp Business opened the PDF share.');
      return result;
    }catch(error){
      const detail=String(error?.message||error||'Unknown Android share error');
      throw new Error('WhatsApp Business PDF handoff failed for customer '+digits+'. The PDF copy is saved in Downloads. Android detail: '+detail);
    }
  }
  await openWhatsApp(digits,message+' The PDF has been saved in Downloads and is ready to attach.');
  return {completed:true,web:true,attachmentRequiresManualSelection:true};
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
