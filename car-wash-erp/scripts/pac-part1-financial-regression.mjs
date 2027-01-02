import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const packageJson = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const packageLock = JSON.parse(await readFile(new URL('../package-lock.json', import.meta.url), 'utf8'));

const moneyToPaise = value => Math.round((Number(value) || 0) * 100);
const moneyFromPaise = value => Math.round(Number(value) || 0) / 100;
const calcStart = app.indexOf('  function calculateInvoiceLinesPaise(lines,discount,registered){');
const calcEnd = app.indexOf('\n  function billSummary(){', calcStart);
assert.ok(calcStart >= 0 && calcEnd > calcStart, 'shared invoice paise calculator exists');
const calculator = app.slice(calcStart, calcEnd);
const { calcLines, calculateInvoiceLinesPaise } = new Function('moneyToPaise', 'moneyFromPaise', 'db', 'billLines', calculator + '; return {calcLines,calculateInvoiceLinesPaise};')(moneyToPaise, moneyFromPaise, { business: { registered: true } }, []);

const exact = calcLines([
  { qty: 1, rate: 0.10, discount: 0.03, taxRate: 18 },
  { qty: 1, rate: 0.20, discount: 0, taxRate: 18 },
  { qty: 1, rate: 0.30, discount: 0, taxRate: 18 }
], 0.07);
assert.deepEqual(exact, { gross: 0.60, lineDisc: 0.03, overall: 0.07, taxable: 0.50, tax: 0.09, grand: 0.59 }, 'discount allocation and GST remain paise-exact');
const edited = calculateInvoiceLinesPaise([
  { qty: 1, rate: 0.10, discount: 0.03, taxRate: 18 },
  { qty: 1, rate: 0.20, discount: 0, taxRate: 18 },
  { qty: 1, rate: 0.30, discount: 0, taxRate: 18 }
], 0.07, true);
assert.equal(edited.grand, exact.grand, 'edited invoices reuse the same paise allocator');
assert.equal(edited.lineDetails.reduce((n, line) => n + line.taxablePaise, 0), 50, 'taxable PDF detail reconciles to invoice taxable amount');
assert.equal(edited.lineDetails.reduce((n, line) => n + line.taxPaise, 0), 9, 'line tax reconciles to invoice GST');

const digitStart = app.indexOf('  function invoiceSearchDigits(value){');
const digitEnd = app.indexOf('\n  function filterInvoices(){', digitStart);
assert.ok(digitStart >= 0 && digitEnd > digitStart, 'invoice search digit normalizer exists');
const digits = new Function(app.slice(digitStart, digitEnd) + '; return invoiceSearchDigits;')();
assert.equal(digits('+91 98765-43210'), '919876543210');
assert.equal(digits('(0261) 246-8100'), '02612468100');
assert.doesNotMatch(app, /replace\(\/\\\\D\/g/, 'escaped digit-regex bug is absent');
assert.match(app, /qDigits=invoiceSearchDigits\(q\)/, 'invoice query uses normalized digits');
assert.match(app, /searchableDigits=invoiceSearchDigits\(searchValues\.filter\(Boolean\)\.join\(' '\)\)/, 'invoice search normalizes phone and registration digits');
const mobileStart=app.indexOf('  function normalizeMobile(value){');
const mobileEnd=app.indexOf('  function normalizeVehicleNumber(value){',mobileStart);
assert.ok(mobileStart>=0&&mobileEnd>mobileStart,'mobile normalization is shared');
const mobileFns=new Function(app.slice(mobileStart,mobileEnd)+'; return {normalizeMobile,formatE164Mobile};')();
assert.equal(mobileFns.formatE164Mobile('09824823200'),'+919824823200','Indian number becomes E.164');
assert.equal(mobileFns.formatE164Mobile('+971 50 123 4567'),'+971501234567','international country code is retained');
assert.match(app,/function editCustomerForm[\s\S]*?phone:formatE164Mobile\(phone\)/,'customer edit stores E.164');
assert.match(app,/function addCustomerForm[\s\S]*?phone:formatE164Mobile\(phone\)/,'customer creation stores E.164');
assert.match(app,/function addCustomerProfileNote[\s\S]*?c\.crmNoteHistory=\[\.\.\.previous,\{id:id\(\),text:note,createdAt:Date\.now\(\),actorLabel:/,'profile note creates dated actor history');
assert.match(app,/function saveCrmCustomer[\s\S]*?history\.push\(\{id:id\(\),text:nextNote\|\|'CRM note cleared',action:nextNote\?'updated':'cleared',createdAt:stamp/,'CRM note edits and clears append an actor-stamped history event');
assert.match(app,/if\(previousNote\)history\.push\(\{id:id\(\),text:previousNote,action:'superseded'/,'replaced CRM note text is retained in history');
assert.match(app,/const legacyNote=!history\.length&&String\(c\.crmNotes\|\|''\)\.trim\(\)\?/,'legacy notes are displayed only when no versioned history exists');
assert.match(app,/async function loadCustomerBookingHistory[\s\S]*?window\.PrimeAutoCareBookings\.list\(\{from_date:'2000-01-01',to_date:through\.toISOString\(\)\.slice\(0,10\),search\}\)/,'profile booking history uses the protected bookings list');
assert.match(app,/function showCustomer[\s\S]*?Booking history[\s\S]*?Service history[\s\S]*?Customer notes & follow-up history/,'profile shows booking/service/note sections');

assert.match(app, /function customerOutstandingSummary[\s\S]*?totalBilled:sumMoney\(invoices,invoiceRevenueAmount\)/, 'customer profile totals aggregate money in paise');
assert.match(app, /const total=sumMoney\(open,invoiceDue\),totalInvoiced=sumMoney\(accountInvoices/, 'outstanding statements use paise-safe totals');
assert.match(app, /function dashboard\(\)[\s\S]*?totalCollectedToday=sumMoney\(/, 'dashboard collection values use paise-safe aggregation');
assert.match(app, /let submitting=false;[\s\S]*?amountPaise=moneyToPaise\(Number\(f\.get\('amount'\)\)\)/, 'collection form validates in paise and prevents duplicate submission');
assert.match(app, /allocatedPaise!==amountPaise/, 'manual allocation must equal the receipt amount');
assert.match(app, /catch\(error\)\{result=\{ok:false,error:String\(error\?\.message/, 'network errors leave collection retry possible');
assert.match(app, /function calculateEditedInvoice\(lines,discount,registered\)\{const result=calculateInvoiceLinesPaise/, 'invoice edits use shared calculator');
assert.match(app, /function invoiceTaxLines\(i\)[\s\S]*?calculateInvoiceLinesPaise/, 'invoice PDF uses shared calculator');
assert.match(app,/PROFESSIONAL CAR WASHING  \\|  PREMIUM FOAM WASH/,'invoice header uses approved main services');
assert.match(app,/INTERIOR CLEANING  \\|  ENGINE BAY CLEANING  \\|  WAX &amp; SHINE TREATMENT/,'invoice header uses interior, engine and finish service groups');
assert.match(app,/TYRE &amp; RIM CLEANING  \\|  ADDITIONAL SERVICES &amp; SUPPLIES  \\|  PREMIUM CUTTING &amp; POLISHING/,'invoice header uses all seven approved service groups');
assert.match(app,/TYRE & RIM CLEANING  \\|  ADDITIONAL SERVICES & SUPPLIES  \\|  PREMIUM CUTTING & POLISHING/,'PDFMake banner uses all seven approved service groups');
assert.match(app, /Number\(line\.discount\|\|0\)>Number\(line\.qty\)\*Number\(line\.rate\)\+\.009/, 'line discount cannot exceed line amount');

const billingStart = app.indexOf('  function billing(){');
const billingEnd = app.indexOf('  function billLineTable(){', billingStart);
assert.ok(billingStart >= 0 && billingEnd > billingStart);
assert.doesNotMatch(app.slice(billingStart, billingEnd), /Registration country\s*\/\s*region|registrationCountry/, 'Registration Country is removed from New Bill UI');
assert.match(app, /vehicleRegistrationCountry:registrationCountry/, 'saved invoice retains vehicle jurisdiction');
assert.match(packageJson.version, /^\d+\.\d+\.\d+$/, 'application version follows semantic versioning');
assert.equal(packageLock.version, packageJson.version);
assert.equal(packageLock.packages[''].version, packageJson.version);
assert.match(app, /Collections:sumMoney\(payments,p=>Number\(p\.amount\)\|\|0\)/, 'date-wise collections are aggregated in integer paise');
assert.match(app, /const cashOutflows=sumMoney\(/, 'date-wise cash outflows are rounded in integer paise');
assert.match(app, /'Cash Remaining From Today Activity':moneyFromPaise\(moneyToPaise\(/, 'date-wise cash remainder uses decimal-safe arithmetic');
assert.match(app, /'Net Online Movement':moneyFromPaise\(moneyToPaise\(/, 'date-wise online movement uses decimal-safe arithmetic');
assert.match(app, /'Cash Expenses':moneyFromPaise\(moneyToPaise\(/, 'date-wise cash expenses use decimal-safe arithmetic');
assert.match(app, /'Staff Advances Recovered':sumMoney\(\[cashAdvanceRecoveries,onlineAdvanceRecoveries\]/, 'combined staff advance recoveries use paise-safe aggregation');
console.log('PASS: Part 1 billing, E.164 customer storage, dated notes, booking/service history, customer collections and approved invoice labels.');
