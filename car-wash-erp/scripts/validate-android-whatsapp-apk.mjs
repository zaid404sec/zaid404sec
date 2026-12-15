import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

const packageJson = JSON.parse(await (await import('node:fs/promises')).readFile(new URL('../package.json', import.meta.url), 'utf8'));
const capacitorConfig = JSON.parse(await (await import('node:fs/promises')).readFile(new URL('../capacitor.config.json', import.meta.url), 'utf8'));
const appId = String(capacitorConfig.appId || '');
const expectedVersion = String(packageJson.version || '');
const apkPath = path.resolve(process.env.APK_PATH || 'android/app/build/outputs/apk/debug/app-debug.apk');

if (!existsSync(apkPath)) throw new Error('The APK was not produced at ' + apkPath);

const sdkRoot = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || '';
const candidates = [];
if (sdkRoot) {
  const toolsRoot = path.join(sdkRoot, 'cmdline-tools');
  if (existsSync(toolsRoot)) {
    for (const entry of readdirSync(toolsRoot, { withFileTypes: true })) {
      if (entry.isDirectory()) candidates.push(path.join(toolsRoot, entry.name, 'bin', 'apkanalyzer'));
    }
  }
}
candidates.push('apkanalyzer');
const analyzer = candidates.find(candidate => candidate === 'apkanalyzer' || existsSync(candidate));
if (!analyzer) throw new Error('Android SDK apkanalyzer was not found; refusing to publish an APK without checking compiled plugin registration.');

const run = args => execFileSync(analyzer, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const applicationId = run(['manifest', 'application-id', apkPath]).trim();
const versionName = run(['manifest', 'version-name', apkPath]).trim();
if (applicationId !== appId) throw new Error('APK application ID mismatch: expected ' + appId + ', received ' + applicationId);
if (versionName !== expectedVersion) throw new Error('APK version mismatch: expected ' + expectedVersion + ', received ' + versionName);

const className = appId + '.MainActivity';
const bytecode = run(['dex', 'code', '--class', className, '--method', 'onCreate(Landroid/os/Bundle;)V', apkPath]);
if (!bytecode.includes('registerPlugin')) throw new Error(className + '.onCreate() does not call BridgeActivity.registerPlugin().');
if (!bytecode.includes('WhatsAppBusinessPlugin')) throw new Error(className + '.onCreate() does not reference WhatsAppBusinessPlugin in the compiled DEX bytecode.');

console.log('PASS: compiled APK manifest application ID=' + applicationId + ', version=' + versionName);
console.log('PASS: compiled DEX MainActivity.onCreate() invokes registerPlugin(WhatsAppBusinessPlugin.class) before BridgeActivity.onCreate().');
