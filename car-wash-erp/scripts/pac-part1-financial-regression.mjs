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
assert.match(app, /phoneDigits=invoiceSearchDigits\(phone\)/, 'stored customer phones use normalized digits');

assert.match(app, /function customerOutstandingSummary[\s\S]*?totalBilled:sumMoney\(invoices,invoiceRevenueAmount\)/, 'customer profile totals aggregate money in paise');
assert.match(app, /const total=sumMoney\(open,invoiceDue\),totalInvoiced=sumMoney\(accountInvoices/, 'outstanding statements use paise-safe totals');
assert.match(app, /function dashboard\(\)[\s\S]*?totalCollectedToday=sumMoney\(/, 'dashboard collection values use paise-safe aggregation');
assert.match(app, /let submitting=false;[\s\S]*?amountPaise=moneyToPaise\(Number\(f\.get\('amount'\)\)\)/, 'collection form validates in paise and prevents duplicate submission');
assert.match(app, /allocatedPaise!==amountPaise/, 'manual allocation must equal the receipt amount');
assert.match(app, /catch\(error\)\{result=\{ok:false,error:String\(error\?\.message/, 'network errors leave collection retry possible');
assert.match(app, /function calculateEditedInvoice\(lines,discount,registered\)\{const result=calculateInvoiceLinesPaise/, 'invoice edits use shared calculator');
assert.match(app, /function invoiceTaxLines\(i\)[\s\S]*?calculateInvoiceLinesPaise/, 'invoice PDF uses shared calculator');
assert.match(app, /Number\(line\.discount\|\|0\)>Number\(line\.qty\)\*Number\(line\.rate\)\+\.009/, 'line discount cannot exceed line amount');

const billingStart = app.indexOf('  function billing(){');
const billingEnd = app.indexOf('  function billLineTable(){', billingStart);
assert.ok(billingStart >= 0 && billingEnd > billingStart);
assert.doesNotMatch(app.slice(billingStart, billingEnd), /Registration country\s*\/\s*region|registrationCountry/, 'Registration Country is removed from New Bill UI');
assert.match(app, /vehicleRegistrationCountry:registrationCountry/, 'saved invoice retains vehicle jurisdiction');
assert.equal(packageJson.version, '2.22.11');
assert.equal(packageLock.version, packageJson.version);
assert.equal(packageLock.packages[''].version, packageJson.version);
assert.match(app, /Collections:sumMoney\(payments,p=>Number\(p\.amount\)\|\|0\)/, 'date-wise collections are aggregated in integer paise');
assert.match(app, /const cashOutflows=sumMoney\(/, 'date-wise cash outflows are rounded in integer paise');
assert.match(app, /'Cash Remaining From Today Activity':moneyFromPaise\(moneyToPaise\(/, 'date-wise cash remainder uses decimal-safe arithmetic');
assert.match(app, /'Net Online Movement':moneyFromPaise\(moneyToPaise\(/, 'date-wise online movement uses decimal-safe arithmetic');
assert.match(app, /'Cash Expenses':moneyFromPaise\(moneyToPaise\(/, 'date-wise cash expenses use decimal-safe arithmetic');
assert.match(app, /'Staff Advances Recovered':sumMoney\(\[cashAdvanceRecoveries,onlineAdvanceRecoveries\]/, 'combined staff advance recoveries use paise-safe aggregation');
console.log('PASS: Part 1 invoice paise calculations, search normalization, customer collection safeguards, PDF parity, preserved jurisdiction and version metadata.');
