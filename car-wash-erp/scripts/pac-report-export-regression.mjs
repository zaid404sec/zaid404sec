import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../src/report-export.js', import.meta.url), 'utf8');
const created = [];
class FakeSheet {
  addRows() {}
  getRow() {
    return { eachCell() {}, getCell() { return {}; } };
  }
  eachRow(callback) { callback({ eachCell() {} }, 1); }
}
class FakeWorkbook {
  constructor() {
    this.xlsx = { writeBuffer: async () => new Uint8Array([80, 75, 3, 4]).buffer };
    created.push(this);
  }
  addWorksheet() { return new FakeSheet(); }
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

console.log('PASS: workbook metadata titles correctly remove .xlsx/.XLSX extensions for business, staff and daily exports.');
