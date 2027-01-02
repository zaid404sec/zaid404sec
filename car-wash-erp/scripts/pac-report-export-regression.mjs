import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../src/report-export.js', import.meta.url), 'utf8');
const appSource = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const created = [];
class FakeSheet {
  constructor(name) { this.name = name; this.rows = []; this.rowCount = 1; }
  addRows(rows) { this.rows.push(...(rows || [])); this.rowCount = this.rows.length + 1; }
  getRow() {
    return { eachCell() {}, getCell() { return {}; } };
  }
  eachRow(callback) { callback({ eachCell() {} }, 1); }
}
class FakeWorkbook {
  constructor() {
    this.worksheets = [];
    this.xlsx = { writeBuffer: async () => new Uint8Array([80, 75, 3, 4]).buffer };
    created.push(this);
  }
  addWorksheet(name) { const sheet = new FakeSheet(name); this.worksheets.push(sheet); return sheet; }
}
const window = {
  ExcelJS: { Workbook: FakeWorkbook },
  WashDeskFileSharer: { save: async () => ({ saved: true }) }
};
vm.runInNewContext(source, { window, Uint8Array, Date, Set, Object, String, btoa: () => 'UEsDBA==' }, { filename: 'report-export.js' });

await window.WashDeskExcel.exportWorkbook({
  filename: 'Monthly-Business-Report.xlsx',
  sales: [], daily: [], expenses: [{Date:'2027-01-02',Category:'Electricity',Amount:100}],
  salaryPayments: [{Date:'2027-01-02',Staff:'Synthetic Staff',Amount:500,'Advance Adjustment':50,'Salary Month':'2027-01'}],
  staff: [], advances: []
});
assert.equal(created.at(-1).title, 'Monthly-Business-Report', 'business workbook title omits the .xlsx suffix');
const monthlyWorkbook = created.at(-1);
assert.ok(monthlyWorkbook.worksheets.some(sheet => sheet.name === 'Staff Salary Payments'),
  'monthly Excel workbook contains a separate staff payroll detail sheet');
assert.equal(monthlyWorkbook.worksheets.find(sheet => sheet.name === 'Staff Salary Payments').rows[0].Amount, 500,
  'monthly Excel payroll sheet keeps posted salary payment rows');
assert.equal(monthlyWorkbook.worksheets.find(sheet => sheet.name === 'Expenses').rows[0].Amount, 100,
  'monthly Excel operating expense sheet excludes payroll rows');

await window.WashDeskExcel.exportStaffStatement({
  filename: 'Staff-Statement.XLSX',
  summary: {}, attendance: [], salaryRows: [], advances: []
});
assert.equal(created.at(-1).title, 'Staff-Statement', 'staff statement title removes the extension case-insensitively');

await window.WashDeskExcel.exportDailyBusinessReport({
  filename: 'Daily-Report.xlsx',
  summary: {'Operating Expenses':100,'Staff Payments':500,'Cash Staff Payments':500,'Online Staff Payments':0},
  sales: [], collections: [],
  supplierPayments: [{Date:'2027-01-01',Supplier:'Synthetic',Purchase:'PO-1',Method:'Cash',Amount:1,Reference:'R1',Note:'test',PaymentId:'P1'}],
  expenses: [{Date:'2027-01-02',Category:'Electricity',Amount:100}],
  salaryPayments: [{Date:'2027-01-02',Staff:'Synthetic Staff','Paid To':'Synthetic Staff',Description:'January payroll',Mode:'Cash',Amount:500,'Advance Adjustment':50,'Salary Month':'2027-01'}]
});
assert.equal(created.at(-1).title, 'Daily-Report', 'daily report title omits the .xlsx suffix');
const salaryWorkbook = created.at(-1);
assert.ok(salaryWorkbook.worksheets.some(sheet => sheet.name === 'Staff Salary Payments'),
  'daily Excel workbook separates salary transactions from operating expenses');
const salarySheet = salaryWorkbook.worksheets.find(sheet => sheet.name === 'Staff Salary Payments');
assert.equal(salarySheet.rows[0].Amount, 500, 'daily Excel workbook carries the posted salary amount');
assert.equal(salarySheet.rows[0]['Advance Adjustment'], 50, 'daily Excel workbook keeps the non-cash advance adjustment visible');

const dailySummarySheet = salaryWorkbook.worksheets.find(sheet => sheet.name === 'Daily Summary');
assert.equal(dailySummarySheet.rows[0]['Cash Staff Payments'], 500,
  'daily Excel summary exports cash salary payments separately');
assert.equal(dailySummarySheet.rows[0]['Online Staff Payments'], 0,
  'daily Excel summary exports online salary payments separately');
assert.match(appSource,/const cashStaffPayments=sumMoney\(salaryRows\.filter\(e=>modeIsCash\(e\.mode\)\)/,
  'cash salary payment total is sourced only from cash salary rows');
assert.match(appSource,/const onlineStaffPayments=sumMoney\(salaryRows\.filter\(e=>!modeIsCash\(e\.mode\)\)/,
  'online salary payment total is sourced only from non-cash salary rows');
assert.match(appSource,/'Cash Staff Payments':cashStaffPayments/);
assert.match(appSource,/'Online Staff Payments':onlineStaffPayments/);
const dailySummary = salaryWorkbook.worksheets.find(sheet => sheet.name === 'Daily Summary').rows[0];
assert.equal(dailySummary['Operating Expenses'], 100, 'daily summary excludes salary from operating expenses');
assert.equal(dailySummary['Staff Payments'], 500, 'daily summary reports payroll separately');
assert.equal(dailySummary['Cash Staff Payments'], 500, 'daily summary separates cash payroll outflow');
assert.equal(dailySummary['Online Staff Payments'], 0, 'daily summary separates online payroll outflow');
assert.ok(source.includes("addSheet(workbook, 'Supplier Payments'"), 'daily Excel workbook includes dated supplier payment detail');
assert.match(source,/supplierPayments = \[\]/);
assert.ok(source.includes("addSheet(workbook, 'Staff Salary Payments'"),
  'daily Excel exporter uses a distinct salary sheet');
assert.match(appSource,/salaryRows=expenseRows\.filter\(e=>e\.category==='Salary'\)/,
  'monthly Excel export reads salary rows separately');
assert.match(appSource,/e\.category!=='Staff Advance'&&e\.category!=='Salary'/,
  'monthly Excel operating expense rows exclude salary transactions');
assert.match(appSource,/salaryPayments,personalExpenses,accounts,staff,advances/,
  'monthly Excel export passes the separated payroll details');
assert.match(appSource,/const salaryRows=dayExpenses\.filter\(e=>e\.category==='Salary'\)/,
  'daily report reads payroll rows separately from operating expenses');
assert.match(appSource,/e\.category!=='Staff Advance'&&e\.category!=='Salary'/,
  'daily operating expense rows exclude posted salary transactions');
assert.match(appSource,/const operatingExpenses=sumMoney\(businessRows,e=>Number\(e\.amount\)\|\|0\)/,
  'daily operating expenses are calculated from non-salary, non-advance business expense rows');
assert.match(appSource,/'Operating Expenses':operatingExpenses/,
  'daily summary uses the single operating-expense calculation');
assert.match(appSource,/'Staff Payments':sumMoney\(salaryRows/,
  'staff payment total is calculated from the separate salary rows');
assert.equal((appSource.match(/section\('STAFF ADVANCE SALARY OFFSETS'/g)||[]).length,2,
  'daily and monthly PDF each contain exactly one staff advance salary-offset section');


await window.WashDeskExcel.exportWorkbook({
  filename: 'Advance-Reconciliation.xlsx', sales: [], daily: [], expenses: [], staff: [], advances: [],
  advanceAdjustments: [{ Date:'2027-01-02', Staff:'Synthetic Staff', AdvanceId:'A-1', Type:'Cash recovery reversal', OriginalAmount:50, Amount:-50, Reference:'REV-1' }],
  advanceRefunds: [{ Date:'2027-01-02', Staff:'Synthetic Staff', AdvanceId:'A-1', Mode:'Cash', Amount:50, Reference:'REF-1', RefundId:'REV-1' }]
});
const businessWorkbook = created.at(-1);
assert.ok(businessWorkbook.worksheets.some(sheet => sheet.name === 'Staff Advance Ledger Events'));
assert.ok(businessWorkbook.worksheets.some(sheet => sheet.name === 'Staff Advance Refunds'));
assert.equal(businessWorkbook.worksheets.find(sheet => sheet.name === 'Staff Advance Ledger Events').rows[0].Type, 'Cash recovery reversal');
assert.equal(businessWorkbook.worksheets.find(sheet => sheet.name === 'Staff Advance Refunds').rows[0].Amount, 50);

await window.WashDeskExcel.exportDailyBusinessReport({
  filename: 'Daily-Advance-Reconciliation.xlsx', summary: {'Staff Advance Cash Refunds':50},
  sales: [], collections: [], expenses: [], advances: [],
  advanceRecoveries: [{ Date:'2027-01-02', Amount:200, ReversedByPeriodEnd:50, NetAtPeriodEnd:150 }],
  advanceAdjustments: [{ Date:'2027-01-02', Type:'Cash recovery reversal', OriginalAmount:50, Amount:-50 }],
  advanceRefunds: [{ Date:'2027-01-02', Amount:50, Mode:'Cash', RefundId:'REV-1' }]
});
const dailyWorkbook = created.at(-1);
assert.ok(dailyWorkbook.worksheets.some(sheet => sheet.name === 'Staff Advance Ledger Events'));
assert.ok(dailyWorkbook.worksheets.some(sheet => sheet.name === 'Staff Advance Refunds'));
assert.equal(dailyWorkbook.worksheets.find(sheet => sheet.name === 'Staff Advance Recoveries').rows[0].NetAtPeriodEnd, 150);
assert.equal(dailyWorkbook.worksheets.find(sheet => sheet.name === 'Staff Advance Refunds').rows[0].Amount, 50);
assert.ok(source.includes("addSheet(workbook, 'Staff Advance Refunds'"));
assert.ok(source.includes("addSheet(workbook, 'Staff Advance Ledger Events'"));

console.log('PASS: workbook metadata titles correctly remove .xlsx/.XLSX extensions for business, staff and daily exports.');
