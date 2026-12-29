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
  ['button', /<button\b[^>]*>/gi],
  ['form', /<form\b[^>]*>/gi],
  ['input', /<input\b[^>]*>/gi],
  ['select', /<select\b[^>]*>/gi],
  ['textarea', /<textarea\b[^>]*>/gi],
  ['link', /<a\b[^>]*href\s*=\s*(["'])[^"']*\1[^>]*>/gi]
];
const expectedByType = {};
let expectedTotal = 5;
for (const [name, pattern] of controlPatterns) {
  const count = [...app.matchAll(pattern)].length + [...crm.matchAll(pattern)].length;
  expectedByType[name] = count + (name === 'button' ? 5 : 0);
  expectedTotal += count;
}
const inventoryRows = inventory.trimEnd().split(/\r?\n/);
assert.equal(inventoryRows.length - 1, expectedTotal,
  'functional inventory must cover each declared control plus five generated Android dock buttons');
assert.ok(app.includes("document.addEventListener('click',e=>{try{const b=e.target.closest('button')"),
  'central click dispatcher missing');
assert.ok(app.includes('function setPage(p)') && app.includes('window.PACSetPage=setPage'),
  'shared navigation API missing');
assert.ok(platform.includes('window.PACSetPage(b.dataset.pacPage)'),
  'Android dock navigation bridge missing');
assert.ok(crm.includes("document.addEventListener('click', event =>"),
  'CRM delegated click handler missing');

// Exercise the real source functions, not a hand-written mock of their logic.
// The browser DOM and native APIs are stubbed; this validates the actual delegated
// click -> setPage -> render path while physical Android hit-testing stays separate.
const renderStart = app.indexOf('  function render(preserveScroll=true){');
const renderEnd = app.indexOf('  function canRenderRemoteUpdate(){', renderStart);
assert.ok(renderStart >= 0 && renderEnd > renderStart, 'actual render() source not found');
const renderSource = app.slice(renderStart, renderEnd);

const setPageStart = app.indexOf('  function setPage(p){');
const setPageEnd = app.indexOf('  window.PACSetPage=setPage;', setPageStart);
assert.ok(setPageStart >= 0 && setPageEnd > setPageStart, 'actual setPage() source not found');
const setPageSource = app.slice(setPageStart, setPageEnd);

const clickStart = app.indexOf("document.addEventListener('click',e=>{try{const b=e.target.closest('button')");
const clickEnd = app.indexOf("document.getElementById('modal-close')", clickStart);
assert.ok(clickStart >= 0 && clickEnd > clickStart, 'actual delegated click listener not found');
const clickSource = app.slice(clickStart, clickEnd);

const appNode = { innerHTML: '', dataset: {}, prepend() {} };
const titleNode = { textContent: '' };
const subtitleNode = { textContent: '' };
const navButtons = ['dashboard', 'bookings'].map(name => ({
  dataset: { page: name }, classList: { toggle(_name, enabled) { this.active = enabled; } }
}));
let scope;
const documentStub = {
  getElementById(id) {
    if (id === 'app') return appNode;
    if (id === 'top-title') return titleNode;
    if (id === 'top-subtitle') return subtitleNode;
    return null;
  },
  querySelectorAll(selector) {
    return selector === '#nav button' ? navButtons : [];
  },
  addEventListener(type, handler) {
    if (type === 'click') scope.delegatedClick = handler;
  },
  createElement() { return { setAttribute() {}, className: '', innerHTML: '' }; }
};
const renderPage = name => () => '<section data-rendered-page="' + name + '">' + name + '</section>';
scope = {
  delegatedClick: null,
  page: 'dashboard',
  document: documentStub,
  window: {
    WashDeskCloud: null,
    PrimeAutoCareMarketingCRM: null,
    scrollX: 0, scrollY: 0,
    scrollTo() {}
  },
  applyPendingRemoteData() {},
  applyWorkspaceRoleNavigation() {},
  setSidebarOpen() {},
  notify(message) { throw new Error('Unexpected notice in navigation test: ' + message); },
  loadBookingCenter() { return Promise.resolve(); },
  dashboard: renderPage('dashboard'),
  billing: renderPage('billing'),
  invoices: renderPage('invoices'),
  customers: renderPage('customers'),
  crm: renderPage('crm'),
  services: renderPage('services'),
  inventory: renderPage('inventory'),
  purchases: renderPage('purchases'),
  expenses: renderPage('expenses'),
  staff: renderPage('staff'),
  reports: renderPage('reports'),
  businessAssistant: renderPage('assistant'),
  aiMarketingCrm: renderPage('ai-marketing-crm'),
  bookings: renderPage('bookings'),
  offers: renderPage('offers'),
  settings: renderPage('settings'),
  wirePage() {},
  remoteRenderPending: false,
  esc(value) { return String(value ?? ''); },
  requestAnimationFrame() {},
  console
};
const exerciseRealNavigation = new Function(
  'scope',
  'with(scope) {' + renderSource + '\n' + setPageSource + '\n' + clickSource +
  '\nreturn { getPage: () => page, isClickRegistered: () => typeof delegatedClick === "function", runClick: () => delegatedClick({ target: { closest: () => ({ dataset: { nav: "bookings" } }) } }) }; }'
);
const navigation = exerciseRealNavigation(scope);
assert.ok(navigation.isClickRegistered(), 'central click dispatcher did not register');
navigation.runClick();
assert.equal(navigation.getPage(), 'bookings', 'delegated click must change the actual page state');
assert.equal(appNode.dataset.page, 'bookings', 'rendered page identity must become Bookings');
assert.match(appNode.innerHTML, /data-rendered-page="bookings"/, 'Bookings renderer must replace prior screen content');
assert.equal(titleNode.textContent, 'Bookings', 'page title must match the rendered Bookings page');
assert.equal(navButtons.find(button => button.dataset.page === 'bookings').classList.active, true,
  'Bookings navigation entry must be active');

console.log('PASS: inventory coverage (' + expectedTotal + ' controls) and actual-source delegated click -> setPage -> render navigation.');
console.log('NOTE: this source harness does not test Android WebView hit-testing, physical taps, backend booking data or native notifications.');
