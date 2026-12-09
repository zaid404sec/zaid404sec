import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root=process.cwd();
const config=JSON.parse(await readFile(path.join(root,'capacitor.config.json'),'utf8'));
const packageName=String(config.appId||'').trim();
if(!/^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_]*)+$/.test(packageName))throw new Error('Invalid Capacitor Android application ID.');
const manifestPath=path.join(root,'android/app/src/main/AndroidManifest.xml');
let manifest=await readFile(manifestPath,'utf8');

if(!manifest.includes('android:name="com.whatsapp.w4b"')){
  if(manifest.includes('<queries>')){
    manifest=manifest.replace('</queries>','    <package android:name="com.whatsapp.w4b" />\n</queries>');
  }else{
    manifest=manifest.replace(/(<manifest\b[^>]*>)/,'$1\n    <queries>\n        <package android:name="com.whatsapp.w4b" />\n    </queries>');
  }
}
const providerName=packageName+'.PrimeAutoCareWhatsAppFileProvider';
const authoritySuffix='.primeautocare.whatsapp.fileprovider';
const providerBlock=[
'        <provider',
'            android:name="'+providerName+'"',
'            android:authorities="' + String.fromCharCode(36) + '{applicationId}'+authoritySuffix+'"',
'            android:exported="false"',
'            android:grantUriPermissions="true">',
'            <meta-data android:name="android.support.FILE_PROVIDER_PATHS" android:resource="@xml/prime_auto_care_file_paths" />',
'        </provider>'
].join('\n');

// Remove only this build script's prior provider entry, never another plugin's provider.
manifest=manifest.replace(/<provider\b(?:(?!<\/provider>)[\s\S])*?android:resource="@xml\/prime_auto_care_file_paths"(?:(?!<\/provider>)[\s\S])*?<\/provider>\s*/g,'');
manifest=manifest.replace('</application>',providerBlock+'\n    </application>');
await writeFile(manifestPath,manifest,'utf8');

const xmlDir=path.join(root,'android/app/src/main/res/xml');
await mkdir(xmlDir,{recursive:true});
await writeFile(path.join(xmlDir,'prime_auto_care_file_paths.xml'),'<?xml version="1.0" encoding="utf-8"?>\n<paths xmlns:android="http://schemas.android.com/apk/res/android">\n    <cache-path name="whatsapp_shared" path="whatsapp/" />\n</paths>\n','utf8');

const javaDir=path.join(root,'android/app/src/main/java',...packageName.split('.'));
await mkdir(javaDir,{recursive:true});
const pluginTemplate=await readFile(path.join(root,'android-native/WhatsAppBusinessPlugin.java'),'utf8');
const providerTemplate=await readFile(path.join(root,'android-native/PrimeAutoCareWhatsAppFileProvider.java'),'utf8');
await writeFile(path.join(javaDir,'WhatsAppBusinessPlugin.java'),pluginTemplate.replace('__APP_PACKAGE__',packageName),'utf8');
await writeFile(path.join(javaDir,'PrimeAutoCareWhatsAppFileProvider.java'),providerTemplate.replace('__APP_PACKAGE__',packageName),'utf8');

async function findMainActivity(dir){
  for(const entry of await readdir(dir,{withFileTypes:true})){
    const child=path.join(dir,entry.name);
    if(entry.isDirectory()){const found=await findMainActivity(child);if(found)return found;}
    else if(entry.name==='MainActivity.java')return child;
  }
  return null;
}
const mainPath=await findMainActivity(path.join(root,'android/app/src/main/java'));
if(!mainPath)throw new Error('Capacitor MainActivity.java was not generated.');
let main=await readFile(mainPath,'utf8');
if(!main.includes('import android.os.Bundle;'))main=main.replace(/(package [^;]+;)/,'$1\n\nimport android.os.Bundle;');
const classMatch=main.match(/public class MainActivity extends BridgeActivity\s*\{/);
if(!classMatch)throw new Error('Unexpected generated MainActivity; cannot register WhatsAppBusinessPlugin safely.');
if(!main.includes('WhatsAppBusinessPlugin.class')){
  main=main.replace(classMatch[0],classMatch[0]+'\n    @Override\n    public void onCreate(Bundle savedInstanceState) {\n        registerPlugin(WhatsAppBusinessPlugin.class);\n        super.onCreate(savedInstanceState);\n    }\n');
}
if(!manifest.includes('com.whatsapp.w4b')||!manifest.includes('PrimeAutoCareWhatsAppFileProvider')||!manifest.includes('primeautocare.whatsapp.fileprovider')||!main.includes('WhatsAppBusinessPlugin.class'))throw new Error('WhatsApp Business native configuration did not complete.');
console.log('PASS: WhatsApp plugin registered with an isolated FileProvider subclass and unique authority '+packageName+authoritySuffix+'.');
