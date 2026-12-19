import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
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

const drawableDir=path.join(root,'android/app/src/main/res/drawable-nodpi');
await mkdir(drawableDir,{recursive:true});
const approvedLogo=path.join(root,'prime-auto-care-logo.jpg');
await copyFile(approvedLogo,path.join(drawableDir,'prime_auto_care_logo.jpg'));

const xmlDir=path.join(root,'android/app/src/main/res/xml');
await mkdir(xmlDir,{recursive:true});
await writeFile(path.join(xmlDir,'prime_auto_care_file_paths.xml'),'<?xml version="1.0" encoding="utf-8"?>\n<paths xmlns:android="http://schemas.android.com/apk/res/android">\n    <cache-path name="whatsapp_shared" path="whatsapp/" />\n</paths>\n','utf8');

const javaDir=path.join(root,'android/app/src/main/java',...packageName.split('.'));
await mkdir(javaDir,{recursive:true});
const pluginTemplate=await readFile(path.join(root,'android-native/WhatsAppBusinessPlugin.java'),'utf8');
const providerTemplate=await readFile(path.join(root,'android-native/PrimeAutoCareWhatsAppFileProvider.java'),'utf8');
await writeFile(path.join(javaDir,'WhatsAppBusinessPlugin.java'),pluginTemplate.replace('__APP_PACKAGE__',packageName),'utf8');
await writeFile(path.join(javaDir,'PrimeAutoCareWhatsAppFileProvider.java'),providerTemplate.replace('__APP_PACKAGE__',packageName),'utf8');

// Generate the exact MainActivity class that the manifest launches. Do not
// rely on a loose recursive search or on a substring check: the previous
// script could print PASS while the compiled APK still contained an empty
// MainActivity with no onCreate() plugin registration.
const mainPath = path.join(javaDir, 'MainActivity.java');
const mainSource = `package ${packageName};

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Capacitor requires custom plugins to be registered before super.
        registerPlugin(WhatsAppBusinessPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
`;
await writeFile(mainPath, mainSource, 'utf8');

const writtenMain = await readFile(mainPath, 'utf8');
const manifestHasLauncherActivity =
  manifest.includes('android:name=".MainActivity"') ||
  manifest.includes('android:name="' + packageName + '.MainActivity"');
if (!manifestHasLauncherActivity ||
    !writtenMain.includes('public class MainActivity extends BridgeActivity') ||
    !writtenMain.includes('public void onCreate(Bundle savedInstanceState)') ||
    !writtenMain.includes('registerPlugin(WhatsAppBusinessPlugin.class);') ||
    writtenMain.indexOf('registerPlugin(WhatsAppBusinessPlugin.class);') > writtenMain.indexOf('super.onCreate(savedInstanceState);')) {
  throw new Error('Generated MainActivity does not register WhatsAppBusinessPlugin before Capacitor bridge startup.');
}
if (!manifest.includes('com.whatsapp.w4b') ||
    !manifest.includes('PrimeAutoCareWhatsAppFileProvider') ||
    !manifest.includes('primeautocare.whatsapp.fileprovider')) {
  throw new Error('WhatsApp Business package visibility or dedicated FileProvider configuration is missing.');
}
console.log('PASS: generated ' + mainPath + ' explicitly registers WhatsAppBusinessPlugin before BridgeActivity.onCreate; package=' + packageName + '.');
console.log('PASS: manifest contains WhatsApp Business package visibility and the isolated PDF FileProvider.');
console.log('PASS: WhatsApp plugin registered with an isolated FileProvider subclass and unique authority '+packageName+authoritySuffix+'.');
