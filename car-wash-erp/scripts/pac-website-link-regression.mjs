import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const siteRoot = path.resolve(scriptDir, '../website');
const entryPages = [
  path.join(siteRoot, 'index.html'),
  path.join(siteRoot, 'booking', 'index.html')
];
const allowedExternalHosts = new Set([
  'prime-auto-care-sigma.vercel.app',
  'raw.githubusercontent.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'wa.me',
  'share.google',
  'www.google.com',
  'maps.google.com',
  'maps.app.goo.gl',
  'challenges.cloudflare.com',
  'images.unsplash.com'
]);
const visitedPages = new Set();
const checkedFiles = new Set();
const errors = [];
const externalHosts = new Set();
let linksChecked = 0;

const decode = value => {
  try { return decodeURIComponent(value); }
  catch { return value; }
};
const exists = async file => {
  try { await access(file); return true; }
  catch { return false; }
};
const htmlAnchors = html => new Set([
  ...[...html.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)].map(m => decode(m[1])),
  ...[...html.matchAll(/\bname\s*=\s*["']([^"']+)["']/gi)].map(m => decode(m[1]))
]);
const attributes = html => {
  const result = [];
  const re = /\b(href|src|poster)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
  for (const m of html.matchAll(re)) result.push({ attribute:m[1].toLowerCase(), value:(m[2] ?? m[3] ?? '').trim() });
  return result;
};
const resolveLocal = (value, fromPage) => {
  const base = value.startsWith('/')
    ? siteRoot
    : path.dirname(fromPage);
  let targetPath = value.startsWith('/')
    ? value.slice(1)
    : value;
  targetPath = decode(targetPath.split('?')[0].split('#')[0]);
  if (!targetPath) return fromPage;
  let target = path.resolve(base, targetPath);
  if (!target.startsWith(siteRoot + path.sep) && target !== siteRoot) {
    throw new Error('Path escapes website root: ' + value);
  }
  if (targetPath.endsWith('/') || !path.extname(targetPath)) {
    const indexFile = path.join(target, 'index.html');
    return indexFile;
  }
  return target;
};
const checkLocal = async (value, fromPage, attribute) => {
  const target = resolveLocal(value, fromPage);
  if (!await exists(target)) {
    errors.push(path.relative(siteRoot, fromPage) + ': broken ' + attribute + ' "' + value + '" resolves to ' + path.relative(siteRoot,target));
    return;
  }
  checkedFiles.add(path.relative(siteRoot,target));
  if (target.endsWith('.html')) {
    const fragment = value.split('#')[1]?.split('?')[0];
    if (fragment) {
      const html = await readFile(target,'utf8');
      if (!htmlAnchors(html).has(decode(fragment))) {
        errors.push(path.relative(siteRoot,fromPage)+': broken anchor "'+value+'" (target '+path.relative(siteRoot,target)+')');
      }
    }
    if (!visitedPages.has(target)) await inspectPage(target);
  }
  if (target.endsWith('.css')) await inspectCss(target);
};
const inspectCss = async file => {
  if (checkedFiles.has(path.relative(siteRoot,file)+'#css')) return;
  checkedFiles.add(path.relative(siteRoot,file)+'#css');
  const css=await readFile(file,'utf8');
  const refs=[...css.matchAll(/url\(\s*(['"]?)(.*?)\1\s*\)/gi)].map(m=>m[2].trim())
    .concat([...css.matchAll(/@import\s+(?:url\()?\s*["']([^"']+)["']/gi)].map(m=>m[1].trim()));
  for(const value of refs){
    if(!value||value.startsWith('#')||/^(data:|blob:|https?:|\/\/)/i.test(value)) continue;
    linksChecked++;
    await checkLocal(value,file,'CSS resource');
  }
};
const inspectPage = async file => {
  if(visitedPages.has(file)) return;
  visitedPages.add(file);
  const html=await readFile(file,'utf8');
  checkedFiles.add(path.relative(siteRoot,file));
  for(const {attribute,value} of attributes(html)){
    if(!value) continue;
    linksChecked++;
    if(value.startsWith('#')){
      if(!htmlAnchors(html).has(decode(value.slice(1)))) errors.push(path.relative(siteRoot,file)+': missing in-page anchor '+value);
      continue;
    }
    if(/^(javascript:|data:|blob:|mailto:|tel:)/i.test(value)) continue;
    if(/^https?:\/\//i.test(value)||value.startsWith('//')){
      const parsed=new URL(value.startsWith('//')?'https:'+value:value);
      if(parsed.protocol!=='https:') errors.push(path.relative(siteRoot,file)+': non-HTTPS external link '+value);
      if(!allowedExternalHosts.has(parsed.hostname.toLowerCase())) {
        errors.push(path.relative(siteRoot,file)+': external host is not in the reviewed allowlist: '+parsed.hostname+' ('+value+')');
      }
      externalHosts.add(parsed.hostname.toLowerCase());
      if(parsed.hostname.toLowerCase()==='prime-auto-care-sigma.vercel.app'&&parsed.pathname!=='') {
        const local=parsed.pathname==='/'?'/':parsed.pathname;
        await checkLocal(local+parsed.search+parsed.hash,file,attribute);
      }
      continue;
    }
    await checkLocal(value,file,attribute);
  }
};

for(const entry of entryPages) assert.ok(await exists(entry),'required website entry page missing: '+entry);
for(const entry of entryPages) await inspectPage(entry);

assert.deepEqual(errors,[], 'public website link audit found broken or unapproved links:\n'+errors.join('\n'));
console.log('PASS: Prime Auto Care main + booking website link audit');
console.log('Entry pages: '+entryPages.map(x=>path.relative(siteRoot,x)).join(', '));
console.log('Local files/routes inspected: '+checkedFiles.size+'; pages crawled: '+visitedPages.size+'; link/resource references: '+linksChecked);
console.log('External hosts (allowlisted, not live HTTP-verified by this static audit): '+[...externalHosts].sort().join(', '));


// Exercise the actual browser connector with a synthetic response. This catches
// validation failures that the static link crawler cannot detect.
const leadCapturePath = path.join(siteRoot, 'pac-lead-capture.js');
const leadCaptureSource = await readFile(leadCapturePath, 'utf8');
const mainSiteHtml = await readFile(entryPages[0], 'utf8');
const bookingSiteHtml = await readFile(entryPages[1], 'utf8');
assert.match(mainSiteHtml, /crm\?\.captureLead/, 'main enquiry form calls the secure CRM lead-capture path');
assert.match(bookingSiteHtml, /captureBookingAfterSuccess/, 'booking page invokes CRM capture after booking creation');
const bookingCreateIndex = bookingSiteHtml.indexOf("request('create-public'");
const bookingLeadIndex = bookingSiteHtml.indexOf('crm?.captureBookingAfterSuccess', bookingCreateIndex);
assert.ok(bookingCreateIndex >= 0 && bookingLeadIndex > bookingCreateIndex, 'booking CRM capture remains after the accepted booking API response');

let postedBody = null;
let requestCount = 0;
const fakeForm = { querySelector: () => null };
const fakeDocument = {
  readyState: 'loading',
  addEventListener: () => {},
  querySelector: selector => selector === 'meta[name="pac-supabase-url"]'
    ? { content: 'https://yhoontzxjndajxxyljxa.supabase.co' }
    : null
};
const leadCaptureSandbox = {
  window: { document: fakeDocument },
  document: fakeDocument,
  fetch: async (_url, options) => {
    requestCount++;
    postedBody = JSON.parse(options.body);
    return { ok: true, json: async () => ({ ok: true, lead_id: 'synthetic-lead', status: 'New' }) };
  }
};
vm.runInNewContext(leadCaptureSource, leadCaptureSandbox, { filename: 'pac-lead-capture.js' });
const leadConnector = leadCaptureSandbox.window.PrimeAutoCareLeadCapture;
assert.ok(leadConnector, 'browser lead-capture connector is exported');
const validLead = await leadConnector.captureLead({
  form: fakeForm,
  name: 'Synthetic Test Customer',
  phone: '+919876543210',
  email: 'owner@example.com',
  source: 'Vercel_Main',
  turnstileToken: 'synthetic-turnstile-token'
});
assert.equal(validLead.ok, true, 'a normal valid email is accepted by CRM lead capture');
assert.equal(postedBody.email, 'owner@example.com', 'valid email is sent unchanged after validation');
assert.equal(postedBody.whatsapp_opt_in, false, 'marketing opt-in stays false unless explicitly checked');
const beforeInvalidEmail = requestCount;
await assert.rejects(
  leadConnector.captureLead({
    form: fakeForm,
    name: 'Synthetic Test Customer',
    phone: '+919876543210',
    email: 'not-an-email',
    source: 'Vercel_Main',
    turnstileToken: 'synthetic-turnstile-token'
  }),
  /valid email address/,
  'malformed email is rejected before the network request'
);
assert.equal(requestCount, beforeInvalidEmail, 'invalid email is never submitted to the CRM endpoint');
console.log('PASS: website lead capture accepts valid email, rejects invalid email, preserves opt-in default, and runs after booking success.');
