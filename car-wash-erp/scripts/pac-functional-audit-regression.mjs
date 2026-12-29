import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const crm = fs.readFileSync(path.join(root, 'src/marketing-crm.js'), 'utf8');
const platform = fs.readFileSync(path.join(root, 'pac-platform.js'), 'utf8');
const inventory = fs.readFileSync(path.join(root, '..', 'docs/functional-audit/button-inventory.csv'), 'utf8');

const controlPatterns = [
  ['button', /<button\\b[^>]*>/gi],
  ['form', /<form\\b[^>]*>/gi],
  ['input', /<input\\b[^>]*>/gi],
  ['select', /<select\\b[^>]*>/gi],
  ['textarea', /<textarea\\b[^>]*>/gi],
  ['link', /<a\\b[^>]*href\\s*=\\s*(["'])[^"']*\\1[^>]*>/gi]
];

const expectedByType = {};
let expectedTotal = 5; // Four Android dock routes and its More button are generated at runtime.
for (const [name, pattern] of controlPatterns) {
  const count = [...app.matchAll(pattern)].length + [...crm.matchAll(pattern)].length;
  expectedByType[name] = count + (name === 'button' ? 5 : 0);
  expectedTotal += count;
}

const lines = inventory.trimEnd().split(/\\r?\\n/);
assert.equal(lines.length - 1, expectedTotal,
  'functional control inventory must cover every declared control plus five generated Android dock buttons');
assert.ok(app.includes("document.addEventListener('click',e=>{try{const b=e.target.closest('button')"),
  'central click dispatcher missing');
assert.ok(app.includes('function setPage(p)') && app.includes('window.PACSetPage=setPage'),
  'shared navigation API missing');
assert.ok(platform.includes('window.PACSetPage(b.dataset.pacPage)'),
  'Android dock navigation bridge missing');
assert.ok(crm.includes("document.addEventListener('click', event =>"),
  'CRM delegated click handler missing');

console.log('PASS: source inventory coverage is current (' + expectedTotal +
  ' total controls; ' + JSON.stringify(expectedByType) +
  '). This is a source-coverage check only, not proof of runtime behavior.');
