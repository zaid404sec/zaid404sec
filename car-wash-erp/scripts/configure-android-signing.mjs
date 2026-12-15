import { appendFile, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const names=['ANDROID_KEYSTORE_BASE64','ANDROID_KEYSTORE_PASSWORD','ANDROID_KEY_ALIAS','ANDROID_KEY_PASSWORD'];
const values=Object.fromEntries(names.map(name=>[name,String(process.env[name]||'').trim()]));
const supplied=names.filter(name=>values[name]);
let variant='debug';

if(supplied.length&&supplied.length!==names.length){
  throw new Error('Android release signing secrets are incomplete. Configure all four encrypted GitHub Actions secrets together or leave all four unset for a debug-only APK.');
}
if(supplied.length===names.length){
  const bytes=Buffer.from(values.ANDROID_KEYSTORE_BASE64.replace(/\s+/g,''),'base64');
  if(bytes.length<512)throw new Error('ANDROID_KEYSTORE_BASE64 did not decode to a plausible keystore file.');
  const keyPath=path.join(process.env.RUNNER_TEMP||os.tmpdir(),'prime-auto-care-release.jks');
  await writeFile(keyPath,bytes,{mode:0o600});
  const gradlePath=path.resolve('android/app/build.gradle');
  let gradle=await readFile(gradlePath,'utf8');
  if(gradle.includes('pacReleaseSigning'))throw new Error('PAC release signing block already exists; refusing to append a duplicate.');
  gradle+=`

// Added only inside the ephemeral CI runner. No key file or password is committed.
android {
  signingConfigs {
    pacReleaseSigning {
      storeFile file(System.getenv('PAC_ANDROID_KEYSTORE_PATH'))
      storePassword System.getenv('ANDROID_KEYSTORE_PASSWORD')
      keyAlias System.getenv('ANDROID_KEY_ALIAS')
      keyPassword System.getenv('ANDROID_KEY_PASSWORD')
    }
  }
  buildTypes {
    release {
      signingConfig signingConfigs.pacReleaseSigning
    }
  }
}
`;
  await writeFile(gradlePath,gradle,'utf8');
  process.env.PAC_ANDROID_KEYSTORE_PATH=keyPath;
  variant='release';
  console.log('Android release signing key configured from encrypted CI secrets. Key material remains under the runner temporary directory.');
}else{
  console.log('Android release signing secrets are not configured. This run will produce a debug APK; do not use it to replace an installed app unless its certificate is independently verified.');
}
const output=process.env.GITHUB_OUTPUT;
if(output)await appendFile(output,'variant='+variant+'\n','utf8');
if(variant==='release'&&process.env.GITHUB_ENV){
  await appendFile(process.env.GITHUB_ENV,'PAC_ANDROID_KEYSTORE_PATH='+process.env.PAC_ANDROID_KEYSTORE_PATH+'\\n','utf8');
}
console.log('Android build variant: '+variant);
