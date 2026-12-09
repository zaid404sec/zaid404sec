import { Capacitor } from '@capacitor/core';
import { AppLauncher } from '@capacitor/app-launcher';
import { Share } from '@capacitor/share';

// Fixed sender app/account identity configured by the owner. The destination remains each customer's saved mobile number.
const WHATSAPP_BUSINESS_NUMBER='917777970261';
const WHATSAPP_BUSINESS_PACKAGE='com.whatsapp.w4b';

function normalizeIndianMobile(value) {
  let digits=String(value||'').replace(/\D/g,'');
  if(digits.length===10)digits='91'+digits;
  else if(digits.length===11&&digits.startsWith('0'))digits='91'+digits.slice(1);
  return digits;
}

async function openSms(phone, body) {
  const digits=normalizeIndianMobile(phone);
  if(digits.length<11)throw new Error('Enter a valid customer mobile number.');
  const message=String(body||'').trim();
  if(!message)throw new Error('The SMS message is empty.');
  if(!Capacitor.isNativePlatform())throw new Error('The SIM-based SMS composer is available in the Android app only.');
  return AppLauncher.openUrl({url:'smsto:+'+digits+'?body='+encodeURIComponent(message)});
}

async function openWhatsApp(phone, body) {
  const digits=normalizeIndianMobile(phone);
  if(digits.length<11)throw new Error('Enter a valid customer mobile number.');
  const message=String(body||'').trim();
  if(!message)throw new Error('The WhatsApp message is empty.');
  const webUrl='https://wa.me/'+digits+'?text='+encodeURIComponent(message);
  if(Capacitor.isNativePlatform()){
    const businessIntent='intent://send?phone='+digits+'&text='+encodeURIComponent(message)+'#Intent;scheme=whatsapp;package='+WHATSAPP_BUSINESS_PACKAGE+';end';
    try{return await AppLauncher.openUrl({url:businessIntent})}
    catch(error){throw new Error('WhatsApp Business could not be opened. Install WhatsApp Business and sign in with the Prime Auto Care account +91 77779 70261. The message destination is the customer mobile number '+digits+'. No message was sent.');}
  }
  window.location.href=webUrl;
}

async function openExternalUrl(value) {
  const parsed=new URL(String(value||''));
  if(parsed.protocol!=='https:')throw new Error('Only secure HTTPS links can be opened.');
  if(Capacitor.isNativePlatform())return AppLauncher.openUrl({url:parsed.href});
  const opened=window.open(parsed.href,'_blank','noopener,noreferrer');
  if(!opened)window.location.href=parsed.href;
  return {opened:true};
}

async function shareText(title, body, dialogTitle) {
  const message=String(body||'').trim();
  if(!message)throw new Error('The offer message is empty.');
  if(!Capacitor.isNativePlatform())throw new Error('Native text sharing is available in the Android app only.');
  return Share.share({title:String(title||'Prime Auto Care'),text:message,dialogTitle:String(dialogTitle||title||'Share')});
}

window.PrimeAutoCareLinks = { openSms, openWhatsApp, openExternalUrl, shareText, getWhatsAppBusinessNumber:()=>WHATSAPP_BUSINESS_NUMBER };
