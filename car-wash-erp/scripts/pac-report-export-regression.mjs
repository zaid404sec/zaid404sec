import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../src/report-export.js', import.meta.url), 'utf8');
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
  sales: [], daily: [], expenses: [], staff: [], advances: []
});
assert.equal(created.at(-1).title, 'Monthly-Business-Report', 'business workbook title omits the .xlsx suffix');

await window.WashDeskExcel.exportStaffStatement({
  filename: 'Staff-Statement.XLSX',
  summary: {}, attendance: [], salaryRows: [], advances: []
});
assert.equal(created.at(-1).title, 'Staff-Statement', 'staff statement title removes the extension case-insensitively');

await window.WashDeskExcel.exportDailyBusinessReport({
  filename: 'Daily-Report.xlsx',
  summary: {}, sales: [], collections: [], supplierPayments: [{Date:'2027-01-01',Supplier:'Synthetic',Purchase:'PO-1',Method:'Cash',Amount:1,Reference:'R1',Note:'test',PaymentId:'P1'}], expenses: []
});
assert.equal(created.at(-1).title, 'Daily-Report', 'daily report title omits the .xlsx suffix');
assert.ok(source.includes("addSheet(workbook, 'Supplier Payments'"), 'daily Excel workbook includes dated supplier payment detail');
assert.match(source,/supplierPayments = \[\]/);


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
