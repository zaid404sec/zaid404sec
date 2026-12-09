import { Capacitor } from '@capacitor/core';
import { AppLauncher } from '@capacitor/app-launcher';
import { Share } from '@capacitor/share';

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
  const url='smsto:+'+digits+'?body='+encodeURIComponent(message);
  return AppLauncher.openUrl({url});
}

async function openWhatsApp(phone, body) {
  const digits=normalizeIndianMobile(phone);
  if(digits.length<11)throw new Error('Enter a valid customer mobile number.');
  const message=String(body||'').trim();
  if(!message)throw new Error('The WhatsApp message is empty.');
  const webUrl='https://wa.me/'+digits+'?text='+encodeURIComponent(message);
  if(Capacitor.isNativePlatform()){
    // Prefer WhatsApp Business on Android when installed; fall back to the
    // standard WhatsApp handler if Business is not available.
    const businessIntent='intent://send?phone='+digits+'&text='+encodeURIComponent(message)+'#Intent;scheme=whatsapp;package=com.whatsapp.w4b;end';
    try{return await AppLauncher.openUrl({url:businessIntent})}catch(error){return AppLauncher.openUrl({url:webUrl})}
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
  return Share.share({
    title:String(title||'Prime Auto Care'),
    text:message,
    dialogTitle:String(dialogTitle||title||'Share')
  });
}

window.PrimeAutoCareLinks = { openSms, openWhatsApp, openExternalUrl, shareText };
