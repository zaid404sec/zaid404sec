import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const app = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).replace(/\r\n?/g, '\n');
const controlInventory = await readFile(new URL('../../docs/functional-audit/button-inventory.csv', import.meta.url), 'utf8');

function blockBetween(startMarker, endMarker, description) {
  const start = app.indexOf(startMarker);
  const end = app.indexOf(endMarker, start + startMarker.length);
  assert.ok(start >= 0 && end > start, description + ' source block exists');
  return app.slice(start, end);
}

const paidSource = blockBetween('function staffSalaryPaid(', 'function staffMonthDayCount(', 'date-aware salary settlement');
const advanceOffsetSource = blockBetween('function staffAdvanceSalaryOffsetNetForMonth(', 'function validateStaffAdvanceReversalInput(', 'date-aware salary advance offsets');
const payrollSource = blockBetween('function staffPayrollBreakdown(', 'function staffAttendanceForDate(', 'date-aware payroll breakdown');
const dashboardSource = blockBetween('function dashboard(){', 'function statusBadge(', 'dashboard and detail actions');
const drilldownSource = blockBetween('function openDashboardDrilldown(', 'function ', 'dashboard drilldown dispatcher');

assert.match(paidSource, /asOfDate=today\(\)/, 'salary settlement accepts an explicit as-of date');
assert.match(paidSource, /invoiceDateKey\(e\.date\)<=cutoff/, 'salary payments posted after the as-of date are excluded');
assert.match(paidSource, /staffAdvanceSalaryOffsetNetForMonth\(a,month,cutoff\)/, 'salary advance offsets use the same as-of date');
assert.match(advanceOffsetSource, /\(!item\?\.date\|\|String\(item\.date\)<=cutoff\)/, 'future-dated salary offset events are excluded until their posting date');
assert.match(payrollSource, /staffAccruedDays\(month,cutoffDate\)/, 'earned payroll days use the selected date');
assert.match(payrollSource, /staffSalaryPaid\(st\.id,month,cutoffDate\)/, 'settled salary uses the same selected date');
assert.match(dashboardSource, /staffSalaryDue\(st,m,t\)/, 'dashboard payroll card uses the selected business date');
assert.match(dashboardSource, /staffAdvanceOutstandingAsOf\(a,t\)/, 'dashboard advances card uses the selected business date');

for (const kind of ['date-expenses','expenses','salary','advances','vehicle-mix']) {
  assert.ok(drilldownSource.includes("if(kind==='" + kind + "')"), kind + ' has a real details view');
}
assert.match(drilldownSource, /invoiceDateKey\(e\.date\)===date/, 'selected-date expense details use exact-date filtering');

assert.ok(drilldownSource.includes("invoiceDateKey(e.date)<=date&&monthKey(e.date)===monthKey(date)"),
  'monthly expense details use the selected month and exclude later dates');
assert.ok(drilldownSource.includes("e.category!=='Staff Advance'&&e.category!=='Salary'"),
  'monthly expense details exclude advance movements and salary settlements');
assert.match(drilldownSource, /staffPayrollBreakdown\(st,selectedMonth,date\)/, 'salary details use the selected date');
assert.match(drilldownSource, /staffAdvanceOutstandingAsOf\(a,date\)/, 'advance details use the selected date');
assert.match(drilldownSource, /vehicleCategory\(invoice\.vehicleType\)/, 'vehicle details classify every saved invoice category');
assert.match(app, /data-dashboard-stat="vehicle-mix\|\$\{esc\(t\)\}"/, 'vehicle mix exposes a working View details control');
assert.ok(controlInventory.includes('PAC-BUTTON-HTML-DASHBOARD-VEHICLE-MIX-DETAILS'),
  'vehicle mix drill-down is represented in the functional control inventory');
assert.ok(controlInventory.includes('PAC-BUTTON-HTML-DASHBOARD-ADVANCE-HISTORY'),
  'staff advance history drill-down is represented in the functional control inventory');
for (const key of ['month-sales','expenses','date-expenses','salary','advances']) {
  assert.ok(dashboardSource.includes("'" + key + "|'+t"), key + ' dashboard card passes its selected date into the detail handler');
}
assert.match(app, /if\(b\.dataset\.dashboardStat\)\{openDashboardDrilldown\(b\.dataset\.dashboardStat\);return\}/,
  'dashboard View details controls are routed through the real delegated click handler');

const db = {
  expenses: [
    { id: 'salary-now', category: 'Salary', staffId: 'S1', date: '2027-01-01', salaryMonth: '2027-01', amount: 100, advanceAdjustment: 50 },
    { id: 'salary-future', category: 'Salary', staffId: 'S1', date: '2027-01-03', salaryMonth: '2027-01', amount: 200, advanceAdjustment: 0 },
    { id: 'salary-voided', category: 'Salary', staffId: 'S1', date: '2027-01-01', salaryMonth: '2027-01', amount: 999, status: 'voided' }
  ],
  staffAdvances: [{
    id: 'ADV-1', staffId: 'S1', date: '2026-12-01', amount: 100,
    adjustments: [
      { id: 'OFF-1', type: 'salary-offset', salaryMonth: '2027-01', date: '2027-01-01', amount: 50 },
      { id: 'OFF-2', type: 'salary-offset', salaryMonth: '2027-01', date: '2027-01-03', amount: 25 },
      { id: 'REV-1', type: 'salary-offset-reversal', sourceAdjustmentKey: 'OFF-1', date: '2027-01-03', amount: 20 }
    ]
  }]
};

const sum = (rows, selector) => (rows || []).reduce((total, row) => total + (selector ? selector(row) : row), 0);
const sandbox = {
  db,
  today: () => '2027-01-04',
  monthKey: value => String(value || '2027-01-04').slice(0, 7),
  invoiceDateKey: value => String(value || '').slice(0, 10),
  activeExpenses: () => db.expenses.filter(row => !row.voidedAt && row.status !== 'voided'),
  staffPayrollMonthEnd: month => month + '-31',
  staffAdvanceIsReversal: item => ['cash-recovery-reversal','salary-offset-reversal'].includes(item?.type),
  staffAdvanceAdjustmentNetAmount: (advance, item, index, asOfDate) => {
    const key = String(item.id || ('legacy:' + advance.id + ':' + index));
    const reversed = sum((advance.adjustments || []).filter(row =>
      ['cash-recovery-reversal','salary-offset-reversal'].includes(row.type) &&
      String(row.sourceAdjustmentKey || '') === key &&
      row.date && String(row.date) <= String(asOfDate)
    ), row => Number(row.amount) || 0);
    return Math.max(0, (Number(item.amount) || 0) - reversed);
  },
  sum,
  Math
};
vm.runInNewContext(advanceOffsetSource + '\nglobalThis.__advanceOffset = staffAdvanceSalaryOffsetNetForMonth;', sandbox);
assert.equal(sandbox.__advanceOffset(db.staffAdvances[0], '2027-01', '2027-01-02'), 50,
  'as-of Jan 2 excludes a future salary offset and a future reversal');
assert.equal(sandbox.__advanceOffset(db.staffAdvances[0], '2027-01', '2027-01-04'), 55,
  'as-of Jan 4 includes the later offset and applies the posted reversal');

vm.runInNewContext(paidSource + '\nglobalThis.__salaryPaid = staffSalaryPaid;', sandbox);
assert.equal(sandbox.__salaryPaid('S1', '2027-01', '2027-01-02'), 150,
  'Jan 2 settled salary includes only the Jan 1 cash payment and its valid offset');
assert.equal(sandbox.__salaryPaid('S1', '2027-01', '2027-01-04'), 350,
  'Jan 4 settled salary includes the additional Jan 3 payment once');

console.log('PASS: dashboard drilldowns and selected-date payroll/advance calculations.');
