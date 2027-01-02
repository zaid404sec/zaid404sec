import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const app = await readFile(new URL('index.html', root), 'utf8');
const start = app.indexOf('  function invoiceSearchNormalize(value)');
const end = app.indexOf('  function filterCustomers()', start);
assert.ok(start >= 0 && end > start, 'invoice search and reset functions are present');
const functionsSource = app.slice(start, end);

const elements = {
  'invoice-search': { value: '' },
  'invoice-month': { value: '' },
  'invoice-day': { value: '' },
  'invoice-status-filter': { value: 'all' },
  'invoice-table': { innerHTML: '' }
};
const db = {
  customers: [
    { id:'c1', name:'John Smith', phone:'+91 98765 43210', city:'Surat' },
    { id:'c2', name:'José Alvarez', phone:'+91 91234 56789', city:'Navsari' }
  ],
  invoices: [
    { id:'i-old', number:'INV-OLD-001', date:'2026-11-15', customerId:'c1', customerNameSnapshot:'John Smith', vehicleNumber:'GJ05AB1234', vehicleName:'Swift', grandTotal:1000, due:400, createdAt:1 },
    { id:'i-new', number:'INV-NEW-002', date:'2026-12-10', customerId:'c2', customerNameSnapshot:'José Alvarez', vehicleNumber:'GJ19CD7788', vehicleName:'Baleno', grandTotal:800, due:0, createdAt:2 },
    { id:'i-cancelled', number:'INV-CAN-003', date:'2026-11-16', customerId:'c1', customerNameSnapshot:'John Smith', vehicleNumber:'GJ05AB1234', vehicleName:'Swift', grandTotal:500, due:0, cancelled:true, createdAt:3 }
  ]
};
const sandbox = {
  db,
  document: { getElementById: id => elements[id] || null },
  invoiceDateKey: value => String(value || ''),
  invoiceDue: invoice => Number(invoice.due || 0),
  invoiceCustomerName: invoice => invoice.customerNameSnapshot || 'Walk-in customer',
  invoiceTable: rows => rows.map(row => row.id).join('|')
};
vm.runInNewContext(functionsSource, sandbox, { filename:'invoice-search-functions.js' });

const runSearch = query => {
  elements['invoice-search'].value = query;
  sandbox.filterInvoices();
  return elements['invoice-table'].innerHTML.split('|').filter(Boolean);
};

assert.deepEqual(runSearch('  JOHN   SMITH  '), ['i-cancelled','i-old'], 'case- and spacing-normalized customer search covers historical invoices');
assert.deepEqual(runSearch('smith'), ['i-cancelled','i-old'], 'partial customer names are searchable');
assert.deepEqual(runSearch('jose'), ['i-new'], 'diacritic-insensitive customer names remain searchable');
assert.deepEqual(runSearch('98765 43210'), ['i-cancelled','i-old'], 'formatted phone search uses normalized digits');
assert.deepEqual(runSearch('GJ-05 AB-1234'), ['i-cancelled','i-old'], 'vehicle registration searches ignore spaces and punctuation');
assert.deepEqual(runSearch('INV-OLD-001'), ['i-old'], 'invoice-number search is preserved');

// Explicit date/month filters remain respected while the default is all history.
elements['invoice-search'].value = 'john';
elements['invoice-month'].value = '2026-12';
sandbox.filterInvoices();
assert.equal(elements['invoice-table'].innerHTML, '', 'an explicitly selected month still narrows the search');
elements['invoice-month'].value = '';
elements['invoice-day'].value = '2026-11-15';
sandbox.filterInvoices();
assert.equal(elements['invoice-table'].innerHTML, 'i-old', 'exact date filtering remains available');

// The All filters button must reset every filter and re-render all invoices.
elements['invoice-search'].value = 'not found';
elements['invoice-month'].value = '2026-12';
elements['invoice-day'].value = '2026-12-10';
elements['invoice-status-filter'].value = 'cancelled';
sandbox.clearInvoiceFilters();
assert.equal(elements['invoice-search'].value, '');
assert.equal(elements['invoice-month'].value, '');
assert.equal(elements['invoice-day'].value, '');
assert.equal(elements['invoice-status-filter'].value, 'all');
assert.deepEqual(elements['invoice-table'].innerHTML.split('|').filter(Boolean), ['i-new','i-cancelled','i-old'], 'clear filters restores all history');

assert.match(app, /clear-invoice-filter[\s\S]{0,500}clearInvoiceFilters|clearInvoiceFilters[\s\S]{0,500}clear-invoice-filter/, 'the visible All filters control is wired to the reset action');
assert.match(app, /id="invoice-month" value=""/, 'invoice history defaults to all months');
console.log('PASS: invoice name, partial, accent, phone, vehicle registration and invoice-number searches; history-wide default; explicit date/month/status filters; and All filters reset.');
