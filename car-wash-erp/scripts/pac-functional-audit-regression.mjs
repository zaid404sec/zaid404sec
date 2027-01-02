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

// Every button nested in a form must declare its intended type explicitly.
// This prevents a future action button from silently becoming a native submit.
const formBlocks = [...app.matchAll(/<form\b[^>]*>[\s\S]*?<\/form>/gi)].map(match => match[0]);
const implicitFormButtons = formBlocks.flatMap(form =>
  [...form.matchAll(/<button\b[^>]*>/gi)]
    .filter(match => !/\btype\s*=/.test(match[0]))
    .map(match => match[0])
);
assert.deepEqual(implicitFormButtons, [],
  'all form-contained buttons must explicitly declare type=button or type=submit');

assert.ok(app.includes("document.addEventListener('click',e=>{try{const row=e.target.closest('[data-booking-row]')"),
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

const clickStart = app.indexOf("document.addEventListener('click',e=>{try{const row=e.target.closest('[data-booking-row]')");
const clickEnd = app.indexOf("document.getElementById('modal-close')", clickStart);
assert.ok(clickStart >= 0 && clickEnd > clickStart, 'actual delegated click listener not found');
const clickSource = app.slice(clickStart, clickEnd);

// Every literal data-action declared in app markup must resolve to a known
// branch in the single delegated dispatcher. This is source coverage only;
// the row remains NOT TESTED until the action is executed end-to-end.
const declaredActions = [
  ...[...app.matchAll(/data-action="([^"]+)"/g)].map(match => match[1]),
  ...[...app.matchAll(/data-action='([^']+)'/g)].map(match => match[1])
].filter(action => action && !action.includes('${'));
const uniqueDeclaredActions = [...new Set(declaredActions)];
const unhandledActions = uniqueDeclaredActions.filter(action =>
  !clickSource.includes("a==='" + action + "'") &&
  !clickSource.includes('a==="' + action + '"') &&
  !clickSource.includes("b.id==='" + action + "'")
);
assert.deepEqual(unhandledActions, [],
  'every literal data-action must be mapped to a delegated action branch');


const appNode = {
  innerHTML: '',
  dataset: {},
  prepend() {},
  querySelector() {
    const start = this.innerHTML.indexOf('<h2>'); const end = this.innerHTML.indexOf('</h2>', start);
    return start >= 0 && end > start ? { textContent: this.innerHTML.slice(start + 4, end).replace(/<[^>]*>/g, '').trim() } : null;
  }
};
const titleNode = { textContent: '' };
const subtitleNode = { textContent: '' };
const navButtons = ['dashboard', 'bookings'].map(name => ({
  dataset: { page: name }, classList: { toggle(_name, enabled) { this.active = enabled; } }
}));
let scope;
let delegatedDefaultPrevented=false;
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
  navigator: { userAgent: 'Capacitor Android' },
  bookingState: {
    loading: false,
    attempted: true,
    bookings: [{
      id: 'pac-test-booking-001',
      booking_code: 'PAC-TEST-001',
      booking_date: '2026-12-29',
      start_time: '10:00',
      customer_name: 'Regression Customer',
      customer_phone: '+919900000000',
      vehicle_number: 'GJ05AB1234',
      vehicle_type: 'Private Car',
      service_type: 'Foam Wash',
      duration_minutes: 30,
      status: 'pending',
      notes: 'Regression booking only'
    }],
    settings: { public_enabled: true, opening_time: '08:30', closing_time: '19:00', slot_minutes: 30, slot_capacity: 1, horizon_days: 14 },
    permissions: { is_owner: true, can_decide_bookings: true },
    filters: {},
    authorisedDevices: [],
    deviceRequests: []
  },
  PUBLIC_BOOKING_URL: 'https://prime-auto-care-sigma.vercel.app/booking/',
  today() { return '2026-12-29'; },
  bookingDateLabel(value) { return String(value); },
  bookingStatusPill(value) { return '<span>' + String(value) + '</span>'; },
  bookingFilterStat(label,value,icon,description,key) { return '<button data-booking-filter="' + key + '">' + label + ' ' + value + '</button>'; },
  stat(label,value) { return '<div>' + label + ' ' + value + '</div>'; },
  pageHead(title,subtitle,actions) { return '<div class="page-head"><h2>' + String(title) + '</h2><p>' + String(subtitle||'') + '</p>' + String(actions||'') + '</div>'; },
  empty(title,description) { return '<div class="empty"><h3>' + title + '</h3><p>' + description + '</p></div>'; },
  window: {
    WashDeskCloud: null,
    PrimeAutoCareMarketingCRM: null,
    PACNavigationDiagnostics: {},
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
  wireCount: 0,
  wirePage() { scope.wireCount += 1; },
  remoteRenderPending: false,
  esc(value) { return String(value ?? ''); },
  requestAnimationFrame() {},
  console
};
const exerciseRealNavigation = new Function(
  'scope',
  'with(scope) {' + renderSource + '\n' + setPageSource + '\n' + clickSource +
  '\nreturn { getPage: () => page, isClickRegistered: () => typeof delegatedClick === "function", runClick: () => delegatedClick({ target: { closest: () => ({ dataset: { nav: "bookings" }, form: {}, type: "submit", hasAttribute: () => false }) }, preventDefault: () => { delegatedDefaultPrevented=true; } }), wasDefaultPrevented: () => delegatedDefaultPrevented }; }'
);
const bookingStart = app.indexOf('  function bookings(){');
const bookingEnd = app.indexOf('  async function submitBookingFilterForm', bookingStart);
assert.ok(bookingStart >= 0 && bookingEnd > bookingStart, 'actual bookings() renderer source not found');
assert.ok(app.includes('bookings:bookings'), 'render map must include the Bookings renderer');
const bookingSource = app.slice(bookingStart, bookingEnd);
const makeBookingRenderer = new Function('scope', ['with(scope) {', bookingSource, 'return bookings;', '}'].join('\n'));
scope.bookings = makeBookingRenderer(scope);

const navigation = exerciseRealNavigation(scope);
assert.ok(navigation.isClickRegistered(), 'central click dispatcher did not register');
navigation.runClick();
assert.equal(navigation.getPage(), 'bookings', 'delegated click must change the actual page state');
assert.equal(scope.wireCount, 1, 'one navigation click must render exactly once');
assert.equal(navigation.wasDefaultPrevented(), true, 'a delegated action button with an implicit submit type must not trigger a second native form submission');
assert.equal(appNode.dataset.page, 'bookings', 'rendered page identity must become Bookings');
assert.match(appNode.innerHTML, /class="page-head"/, 'actual Bookings page header must render into the app container');
assert.equal(titleNode.textContent, 'Bookings', 'page title must match the rendered Bookings page');
assert.equal(navButtons.find(button => button.dataset.page === 'bookings').classList.active, true,
  'Bookings navigation entry must be active');
assert.match(appNode.innerHTML, /PAC-TEST-001/, 'actual Bookings renderer must emit the pending booking row');
assert.match(appNode.innerHTML, /Accept/, 'actual Bookings renderer must emit Accept action for an authorised Owner');
assert.match(appNode.innerHTML, /Decline/, 'actual Bookings renderer must emit Decline action for an authorised Owner');
assert.doesNotMatch(appNode.innerHTML, /Business Overview/i, 'Bookings render must not fall back to Business Overview');
assert.equal(scope.window.PACNavigationDiagnostics.requestedPage, 'bookings', 'diagnostics must capture requested page');
assert.equal(scope.window.PACNavigationDiagnostics.renderedPage, 'bookings', 'diagnostics must capture rendered page');
assert.equal(scope.window.PACNavigationDiagnostics.contentHeading, 'Bookings', 'diagnostics must capture actual content heading');
assert.equal(scope.window.PACNavigationDiagnostics.routeContentMismatch, false, 'Bookings must not be flagged as Business Overview');

const shellGuardStart = app.indexOf('  let staffAttendanceMessagingSubmitWired=false;');
const shellGuardEnd = app.indexOf('  function wirePage(){', shellGuardStart);
assert.ok(shellGuardStart >= 0 && shellGuardEnd > shellGuardStart, 'one-time Staff Attendance Messaging submit guard missing');
const guardSource = app.slice(shellGuardStart, shellGuardEnd);
const wireStart = app.indexOf('  function wirePage(){');
const wireEnd = app.indexOf('  function addLine(){', wireStart);
assert.ok(wireStart >= 0 && wireEnd > wireStart, 'wirePage source missing');
const wireSource = app.slice(wireStart, wireEnd);
assert.ok(wireSource.includes('wireStaffAttendanceMessagingSubmit();'), 'wirePage must call the guarded submit initializer');
assert.ok(!wireSource.includes("querySelectorAll('[data-nav]')"), 'navigation must have one delegated owner; per-render direct listeners cause duplicate navigation/rendering');
assert.ok(!wireSource.includes("document.addEventListener('submit'"), 'wirePage must not register a duplicate document submit listener');
const guardScope = {
  staffAttendanceMessagingSubmitWired: false,
  document: { addEventListener(type,handler) { guardScope.handlers[type] = guardScope.handlers[type] || []; guardScope.handlers[type].push(handler); } },
  handlers: {},
  saveCalls: 0,
  saveStaffAttendanceMessagingSettings() { guardScope.saveCalls += 1; }
};
new Function('scope', ['with(scope) {', guardSource, 'wireStaffAttendanceMessagingSubmit();', 'wireStaffAttendanceMessagingSubmit();', '}'].join('\n'))(guardScope);
assert.equal(guardScope.handlers.submit?.length, 1, 'repeated initialisation must register one settings submit listener');
guardScope.handlers.submit[0]({ target: { id: 'staff-attendance-messaging-settings' } });
assert.equal(guardScope.saveCalls, 1, 'settings submit callback must execute exactly once');

console.log('PASS: '+(inventoryRows.length-1)+'-control inventory, '+uniqueDeclaredActions.length+' literal data-action mappings, single-dispatch navigation, implicit-submit protection, actual Bookings renderer, route diagnostics, and idempotent Staff Attendance Messaging submit listener.');
console.log('NOTE: Android physical touch/hit-testing, backend booking persistence, and native notifications still require device/provider acceptance.');

