import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const app = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).replace(/\r\n?/g, '\n');
const start = app.indexOf('// Pure recovery guards are kept separate');
const end = app.indexOf('function openStaffAdvanceRecoveryForm(staffId)', start);
assert.ok(start >= 0 && end > start, 'the live recovery guard helpers are present in the application');
const helperSource = app.slice(start, end);
const sandbox = { today: () => '2026-12-27' };
vm.runInNewContext(`${helperSource}
globalThis.__recovery = {
  validateStaffAdvanceRecoveryInput,
  hasDuplicateStaffAdvanceRecovery,
  planStaffAdvanceRecoveryAllocation,
  beginStaffAdvanceRecoverySubmission,
  releaseStaffAdvanceRecoverySubmission
};`, sandbox);
const core = sandbox.__recovery;

// Invalid input is rejected before the submission lock is taken, so the
// submit button stays enabled and the user can correct the form.
const invalidAmount = core.validateStaffAdvanceRecoveryInput(
  { amount: '0', date: '2026-12-27', receivedBy: 'Owner' }, 500, '2026-12-27'
);
assert.equal(invalidAmount.ok, false, 'zero-amount recovery is rejected');
const invalidDate = core.validateStaffAdvanceRecoveryInput(
  { amount: '100', date: '2026-02-30', receivedBy: 'Owner' }, 500, '2026-12-27'
);
assert.equal(invalidDate.ok, false, 'impossible calendar dates are rejected');
const futureDate = core.validateStaffAdvanceRecoveryInput(
  { amount: '100', date: '2026-12-28', receivedBy: 'Owner' }, 500, '2026-12-27'
);
assert.equal(futureDate.ok, false, 'future recovery dates are rejected');
const stateAfterInvalid = { submitting: false };
assert.equal(core.beginStaffAdvanceRecoverySubmission(stateAfterInvalid), true,
  'an invalid attempt does not leave the submit gate locked');
core.releaseStaffAdvanceRecoverySubmission(stateAfterInvalid);

// Duplicate references are rejected before locking or mutating financial data.
const history = [{
  staffId: 'staff-1',
  adjustments: [{ type: 'cash-recovery', reference: 'UPI-REF-001', amount: 100 }]
}];
assert.equal(core.hasDuplicateStaffAdvanceRecovery(history, 'staff-1', 'upi-ref-001'), true,
  'duplicate payment references are rejected regardless of letter case');
assert.equal(core.hasDuplicateStaffAdvanceRecovery(history, 'staff-2', 'upi-ref-001'), false,
  'a different staff member has an independent reference namespace');
const stateAfterDuplicate = { submitting: false };
assert.equal(core.beginStaffAdvanceRecoverySubmission(stateAfterDuplicate), true,
  'a duplicate-reference rejection does not leave the submit gate locked');
core.releaseStaffAdvanceRecoverySubmission(stateAfterDuplicate);

// A successful recovery allocates oldest-first and accepts only one submit.
const valid = core.validateStaffAdvanceRecoveryInput(
  { amount: '250.00', date: '2026-12-27', receivedBy: 'Prime Auto Care Owner' }, 500, '2026-12-27'
);
assert.equal(valid.ok, true, 'valid recovery input is accepted');
assert.equal(valid.amount, 250);
const advances = [
  { id: 'newer', staffId: 'staff-1', date: '2026-12-10', createdAt: 2, open: 300 },
  { id: 'older', staffId: 'staff-1', date: '2026-12-01', createdAt: 1, open: 100 },
  { id: 'other-staff', staffId: 'staff-2', date: '2026-11-01', createdAt: 0, open: 900 }
];
const plan = core.planStaffAdvanceRecoveryAllocation(
  advances, 'staff-1', valid.amount, advance => advance.open, '2026-12-27'
);
assert.deepEqual(JSON.parse(JSON.stringify(plan.allocations)), [
  { advanceId: 'older', amount: 100, priorOutstanding: 100, remainingOutstanding: 0 },
  { advanceId: 'newer', amount: 150, priorOutstanding: 300, remainingOutstanding: 150 }
], 'successful recovery is allocated oldest outstanding advance first');
assert.equal(plan.allocated, 250);
assert.equal(plan.remaining, 0);

// Back-dated receipts cannot consume advances that had not yet been issued.
// They also use the balance as of the selected receipt date, not today's balance.
const datedAdvances = [
  { id: 'issued-before', staffId: 'staff-1', date: '2026-11-01', createdAt: 1, open: 120 },
  { id: 'issued-after', staffId: 'staff-1', date: '2026-12-20', createdAt: 2, open: 500 }
];
const datedPlan = core.planStaffAdvanceRecoveryAllocation(
  datedAdvances, 'staff-1', 100, advance => advance.open, '2026-12-10'
);
assert.deepEqual(JSON.parse(JSON.stringify(datedPlan.allocations)), [
  { advanceId: 'issued-before', amount: 100, priorOutstanding: 120, remainingOutstanding: 20 }
], 'a back-dated recovery can only allocate to advances issued on or before its receipt date');
assert.equal(datedPlan.remaining, 0);
const tooEarly = core.planStaffAdvanceRecoveryAllocation(
  datedAdvances, 'staff-1', 150, advance => advance.open, '2026-11-15'
);
assert.deepEqual(JSON.parse(JSON.stringify(tooEarly.allocations)), [
  { advanceId: 'issued-before', amount: 120, priorOutstanding: 120, remainingOutstanding: 0 }
], 'FIFO cannot allocate a back-dated receipt against advances issued after the receipt date');
assert.equal(tooEarly.remaining, 30, 'unallocatable amount remains due rather than shifting into a future advance');
const successfulSubmission = { submitting: false };
assert.equal(core.beginStaffAdvanceRecoverySubmission(successfulSubmission), true,
  'first valid submit is accepted');
assert.equal(core.beginStaffAdvanceRecoverySubmission(successfulSubmission), false,
  'a second submit while the first is saving is blocked');
assert.equal(successfulSubmission.submitting, true,
  'successful submission remains locked until the form closes');

// Ensure the real UI handler uses these tested guards in the correct order
// and always restores the submit button on rejection or failed persistence.
const formStart = app.indexOf("form?.addEventListener('submit'", end);
const formEnd = app.indexOf('\n    });\n  }', formStart);
assert.ok(formStart > end && formEnd > formStart, 'recovery form submit handler is present');
const handler = app.slice(formStart, formEnd);
const validationAt = handler.indexOf('validateStaffAdvanceRecoveryInput(');
const duplicateAt = handler.indexOf('hasDuplicateStaffAdvanceRecovery(');
const allocationAt = handler.indexOf('planStaffAdvanceRecoveryAllocation(');
const beginAt = handler.indexOf('beginStaffAdvanceRecoverySubmission(');
const disableAt = handler.indexOf('submitButton.disabled=true');
const saveAt = handler.indexOf('if(!save())');
assert.ok(validationAt >= 0 && validationAt < duplicateAt && duplicateAt < allocationAt &&
  allocationAt < beginAt && beginAt < disableAt && disableAt < saveAt,
  'validation, duplicate detection and allocation run before the button is disabled');
assert.match(app, /const rejectSubmit=message=>\{releaseSubmit\(\);notify\(message\)\}/,
  'every rejected or failed submit resets the lock and re-enables the button');
assert.match(handler, /if\(!save\(\)\)\{restoreDatabase\(before\);rejectSubmit\(/,
  'failed persistence restores financial data and re-enables the form');
assert.match(handler, /catch\(error\)\{\s*restoreDatabase\(before\);rejectSubmit\(/,
  'exceptions restore financial data and re-enable the form');
assert.match(handler, /closeModal\(\);render\(\);notify\(/,
  'successful recovery closes the form while the submission gate remains locked');

// Verify the date-aware advance accounting helper independently using
// existing ledger rows. No database or live Owner data is changed by this test.
const breakdownStart = app.indexOf('function staffAdvanceIsReversal(item)');
const breakdownEnd = app.indexOf('function deleteStaffAdvance(advanceId)', breakdownStart);
assert.ok(breakdownStart >= 0 && breakdownEnd > breakdownStart, 'date-aware staff advance accounting helpers are present');
const accountingSandbox = { today: () => '2026-12-27', sum: (rows, fn) => rows.reduce((total, row) => total + fn(row), 0) };
vm.runInNewContext(`${app.slice(breakdownStart, breakdownEnd)}
globalThis.__accounting = { staffAdvanceIsReversal, staffAdvanceAdjustmentKey, staffAdvanceAdjustmentReversedAmount, staffAdvanceAdjustmentNetAmount, staffAdvanceGrossAdjustmentAmount, staffAdvanceSalaryOffsetNetForMonth, validateStaffAdvanceReversalInput, hasDuplicateStaffAdvanceReversalReference, staffAdvanceRecoveredAmount, staffAdvanceAdjustmentBreakdown, staffAdvanceOutstandingAsOf };
`, accountingSandbox);
const accounting = accountingSandbox.__accounting;
const ledgerAdvance = {
  amount: 300,
  recoveredAmount: 160,
  adjustments: [
    { date: '2026-11-20', amount: 50, salaryMonth: '2026-11' },
    { date: '2026-12-20', type: 'cash-recovery', amount: 75, reference: 'CASH-001' },
    { date: '2026-12-28', type: 'cash-recovery', amount: 25, reference: 'FUTURE-001' },
    { amount: 10 }
  ]
};
const asOfBeforeCash = accounting.staffAdvanceAdjustmentBreakdown(ledgerAdvance, '2026-12-19');
assert.equal(asOfBeforeCash.salaryAdjustment, 50, 'salary offsets are included by their recorded adjustment date');
assert.equal(asOfBeforeCash.cashRecovery, 0, 'cash recovery received later is excluded from earlier periods');
assert.equal(asOfBeforeCash.undatedAdjustment, 10, 'undated legacy adjustments are kept separate');
assert.equal(asOfBeforeCash.outstandingAtDate, 250, 'historical outstanding uses dated transactions only');
const asOfAfterCash = accounting.staffAdvanceAdjustmentBreakdown(ledgerAdvance, '2026-12-20');
assert.equal(asOfAfterCash.salaryAdjustment, 50);
assert.equal(asOfAfterCash.cashRecovery, 75, 'direct cash recovery is included on its actual receipt date');
assert.equal(asOfAfterCash.outstandingAtDate, 175);
const payrollPostedLater = accounting.staffAdvanceAdjustmentBreakdown({
  amount:3030,recoveredAmount:3030,
  adjustments:[{date:'2026-12-05',salaryMonth:'2026-11',amount:3030}]
},'2026-11-30');
assert.equal(payrollPostedLater.salaryAdjustment,3030,'salary adjustment follows its allocated payroll month even when the payment was posted later');
assert.equal(payrollPostedLater.salaryAdjustmentByDate,0,'daily cash-flow report continues to use the actual salary payment posting date');
assert.equal(payrollPostedLater.outstandingAtDate,0,'November payroll-period advance balance is settled by its November allocation');

assert.equal(asOfAfterCash.currentOutstanding, 165, 'current balance includes undated legacy settlements but excludes future-dated recovery rows');
assert.equal(accounting.staffAdvanceOutstandingAsOf(ledgerAdvance, '2026-12-20'), 175);
assert.equal(accounting.staffAdvanceOutstandingAsOf(ledgerAdvance, '2026-12-27'), 165, 'today’s balance counts undated legacy settlement without counting a future-dated recovery');

console.log('PASS: staff advance recovery validation retries, impossible/future dates, duplicate references, FIFO allocation, back-date eligibility, single-submit lock, failure unlock and success close.');
console.log('PASS: advance balance reporting separates dated payroll offsets, direct cash receipts, undated legacy records and later transactions.');


// Reversals are append-only linked events. They do not change the original
// recovery or payroll-offset row, and they are recognised only from the
// reversal date onward.
const reversalAdvance = {
  id: 'advance-cash-1', staffId: 'staff-1', amount: 500, recoveredAmount: 200,
  adjustments: [{ id: 'cash-rec-1', type: 'cash-recovery', date: '2026-12-20', amount: 200, mode: 'Cash', reference: 'CASH-001' }]
};
const cashKey = accounting.staffAdvanceAdjustmentKey(reversalAdvance, reversalAdvance.adjustments[0], 0);
const cashBeforeReversal = accounting.staffAdvanceAdjustmentBreakdown(reversalAdvance, '2026-12-24');
assert.equal(cashBeforeReversal.cashRecovery, 200);
assert.equal(cashBeforeReversal.outstandingAtDate, 300);
const cashReversalValidation = accounting.validateStaffAdvanceReversalInput(
  reversalAdvance, cashKey, { amount: '50.00', date: '2026-12-25', reason: 'Duplicate receipt correction' }, '2026-12-27'
);
assert.equal(cashReversalValidation.ok, true);
assert.equal(cashReversalValidation.reversalType, 'cash-recovery-reversal');
reversalAdvance.adjustments.push({
  id: 'cash-rev-1', type: cashReversalValidation.reversalType,
  sourceAdjustmentKey: cashReversalValidation.sourceAdjustmentKey,
  date: cashReversalValidation.date, amount: cashReversalValidation.amount,
  reason: cashReversalValidation.reason, reference: 'REV-001'
});
assert.equal(accounting.staffAdvanceAdjustmentBreakdown(reversalAdvance, '2026-12-24').outstandingAtDate, 300,
  'a later reversal does not rewrite the earlier historical balance');
const cashAfterPartialReversal = accounting.staffAdvanceAdjustmentBreakdown(reversalAdvance, '2026-12-25');
assert.equal(cashAfterPartialReversal.cashRecovery, 150);
assert.equal(cashAfterPartialReversal.cashRecoveryReversed, 50);
assert.equal(cashAfterPartialReversal.outstandingAtDate, 350);
assert.equal(accounting.staffAdvanceRecoveredAmount(reversalAdvance), 150,
  'current recovered amount nets the linked reversal rather than counting the gross original receipt');
const overCashReversal = accounting.validateStaffAdvanceReversalInput(
  reversalAdvance, cashKey, { amount: '150.01', date: '2026-12-26', reason: 'Over reversal attempt' }, '2026-12-27'
);
assert.equal(overCashReversal.ok, false, 'the cumulative reversal cannot exceed the original receipt');
const duplicateReversalReference = accounting.hasDuplicateStaffAdvanceReversalReference([
  { staffId: 'staff-1', adjustments: [{ type: 'cash-recovery-reversal', reference: 'REV-001' }] }
], 'staff-1', 'rev-001');
assert.equal(duplicateReversalReference, true, 'reversal references are unique per staff member');

const salaryAdvance = {
  id: 'advance-salary-1', staffId: 'staff-1', amount: 500, recoveredAmount: 200,
  adjustments: [{ id: 'salary-offset-1', type: 'salary-offset', date: '2026-11-30', salaryMonth: '2026-11', amount: 200 }]
};
const salaryKey = accounting.staffAdvanceAdjustmentKey(salaryAdvance, salaryAdvance.adjustments[0], 0);
const salaryReversalValidation = accounting.validateStaffAdvanceReversalInput(
  salaryAdvance, salaryKey, { amount: '75.00', date: '2026-12-05', reason: 'Payroll offset correction' }, '2026-12-27'
);
assert.equal(salaryReversalValidation.ok, true);
assert.equal(salaryReversalValidation.reversalType, 'salary-offset-reversal');
salaryAdvance.adjustments.push({
  id: 'salary-rev-1', type: salaryReversalValidation.reversalType,
  sourceAdjustmentKey: salaryReversalValidation.sourceAdjustmentKey,
  date: salaryReversalValidation.date, amount: salaryReversalValidation.amount,
  reason: salaryReversalValidation.reason
});
assert.equal(accounting.staffAdvanceSalaryOffsetNetForMonth(salaryAdvance, '2026-11', '2026-11-30'), 200,
  'reversal does not alter the earlier payroll period');
assert.equal(accounting.staffAdvanceSalaryOffsetNetForMonth(salaryAdvance, '2026-11', '2026-12-05'), 125,
  'reversal reduces the linked salary offset from its effective reversal date');
assert.equal(accounting.staffAdvanceAdjustmentBreakdown(salaryAdvance, '2026-11-30').outstandingAtDate, 300);
const salaryAfterReversal = accounting.staffAdvanceAdjustmentBreakdown(salaryAdvance, '2026-12-05');
assert.equal(salaryAfterReversal.salaryAdjustment, 125);
assert.equal(salaryAfterReversal.salaryAdjustmentReversed, 75);
assert.equal(salaryAfterReversal.outstandingAtDate, 375);
assert.equal(salaryAfterReversal.currentOutstanding, 375);

const legacySalary = { id: 'legacy-advance', amount: 100, recoveredAmount: 40, adjustments: [{ date: '2026-12-01', salaryMonth: '2026-12', amount: 40 }] };
const legacyKey = accounting.staffAdvanceAdjustmentKey(legacySalary, legacySalary.adjustments[0], 0);
assert.equal(legacyKey, 'legacy:legacy-advance:0', 'pre-existing salary offsets receive a deterministic read-only reversal key');
const legacyReversal = accounting.validateStaffAdvanceReversalInput(
  legacySalary, legacyKey, { amount: '10.00', date: '2026-12-02', reason: 'Legacy row correction' }, '2026-12-27'
);
assert.equal(legacyReversal.ok, true, 'a pre-existing salary offset without an ID can be reversed without rewriting it');
legacySalary.adjustments.push({
  id: 'legacy-rev-1', type: 'salary-offset-reversal',
  sourceAdjustmentKey: legacyReversal.sourceAdjustmentKey,
  date: legacyReversal.date, amount: legacyReversal.amount, reason: legacyReversal.reason
});
assert.equal(accounting.staffAdvanceAdjustmentBreakdown(legacySalary, '2026-12-27').salaryAdjustment, 30);
assert.equal(legacySalary.adjustments[0].id, undefined, 'the old salary-offset row was not modified to add an ID');

const beforeSourceDate = accounting.validateStaffAdvanceReversalInput(
  reversalAdvance, cashKey, { amount: '1.00', date: '2026-12-19', reason: 'Backdated reversal' }, '2026-12-27'
);
assert.equal(beforeSourceDate.ok, false, 'a reversal cannot predate its source receipt');
const invalidReason = accounting.validateStaffAdvanceReversalInput(
  reversalAdvance, cashKey, { amount: '1.00', date: '2026-12-26', reason: 'No' }, '2026-12-27'
);
assert.equal(invalidReason.ok, false, 'a reversal requires a meaningful correction reason');
const tooPrecise = accounting.validateStaffAdvanceReversalInput(
  reversalAdvance, cashKey, { amount: '0.001', date: '2026-12-26', reason: 'Too much precision' }, '2026-12-27'
);
assert.equal(tooPrecise.ok, false, 'reversal amounts cannot exceed two decimal places');
assert.match(app, /staffAdvanceSalaryOffsetNetForMonth\(a,month,cutoff\)/,
  'payroll settled totals use the net salary-offset events as of the selected business-date cutoff');
assert.match(app, /type:'salary-offset'.*salaryMonth/,
  'new salary offsets receive a stable identity and an explicit event type');
assert.match(app, /function staffAdvanceOpenAmount\(a\)\{return staffAdvanceOutstandingAsOf\(a,today\(\)\);\}/,
  'salary allocation uses the net advance balance after linked reversals');

console.log('PASS: append-only cash-recovery and payroll-offset reversals, historical date boundaries, cumulative reversal limits, legacy salary rows and net payroll offsets.');

assert.match(app, /staffAdvanceOutstandingAsOf\(a,selectedPayroll\.periodEnd\)>.009/,
  'payroll allocation must use the selected period-end balance, not today\'s current balance');
assert.match(app, /staffAdvanceOutstandingAsOf\(advance,selectedPayroll\.periodEnd\),take=Math\.min\(balance,remaining\)/,
  'salary offsets cannot consume a balance that only exists after the selected payroll period');

assert.match(app, /function openStaffAdvanceReversalForm\(staffId,advanceId,sourceKey\)/,
  'staff advance history exposes a real reversal form');
assert.match(app, /type:validation\.reversalType,date:validation\.date,amount:validation\.amount,sourceAdjustmentKey:validation\.sourceAdjustmentKey/,
  'reversal UI appends a linked correction event instead of modifying the source row');
assert.match(app, /staffAdvanceReversal:true,advanceReversalId:operationId/,
  'a real cash refund is recorded as a separately linked staff-advance cash-out entry');
assert.match(app, /Issued staff advances are permanent financial records and cannot be deleted/,
  'posted staff advances cannot be hard-deleted');
assert.match(app, /if\(advanceToEdit\)\{notify\("An issued staff advance is a permanent financial record/,
  'posted staff advances cannot be edited');
assert.match(app, /data-staff-advance-reverse=/,
  'advance history includes a Reverse remaining action for original adjustments');
assert.match(app, /History \/ reverse/,
  'staff advance register no longer exposes edit/delete for issued financial rows');

assert.ok(app.includes('data-staff-advance-history="${esc(a.staffId)}"'),
  'register history action carries the actual staff ID in its rendered attribute');
assert.ok(app.includes('data-staff-advance-recover="${esc(a.staffId)}"'),
  'register collection action carries the actual staff ID in its rendered attribute');

// Shared daily/monthly report projection: same helper feeds all report formats.
const projectionStart = app.indexOf('function buildStaffAdvancePeriodProjection(');
const projectionEnd = app.indexOf('function staffAdvanceReportHtml()', projectionStart);
assert.ok(projectionStart >= 0 && projectionEnd > projectionStart, 'shared Staff Advance projection is present');
const projectionSandbox = { ...accountingSandbox, ...accounting };
vm.runInNewContext(app.slice(projectionStart, projectionEnd) + '\nglobalThis.__project = buildStaffAdvancePeriodProjection;\n', projectionSandbox);
const project = projectionSandbox.__project;
const cashProjectionAdvance = { id:'P-1',staffId:'S-1',date:'2026-12-01',amount:500,mode:'Cash',reason:'Emergency',recoveredAmount:200,adjustments:[{id:'RC-1',type:'cash-recovery',date:'2026-12-02',amount:200,mode:'Cash',reference:'R-200'}] };
const cashD1 = project({advances:[cashProjectionAdvance],expenses:[],staff:[{id:'S-1',name:'A'}],fromDate:'2026-12-02',toDate:'2026-12-02',salaryBasis:'salaryMonth'});
assert.equal(cashD1.cashRecoveryGross,200);assert.equal(cashD1.cashRecoveryReversed,0);assert.equal(cashD1.netCashRecovery,200);assert.equal(cashD1.closingOutstanding,300);assert.equal(cashD1.refundTotal,0);
cashProjectionAdvance.adjustments.push({id:'REV-C1',operationId:'REV-C1',type:'cash-recovery-reversal',date:'2026-12-03',amount:50,sourceAdjustmentKey:'RC-1',sourceAdjustmentId:'RC-1',sourceType:'cash-recovery',refundIssued:false,reason:'Incorrect receipt',reference:'REV-50'});
const cashD2 = project({advances:[cashProjectionAdvance],expenses:[],staff:[{id:'S-1',name:'A'}],fromDate:'2026-12-03',toDate:'2026-12-03',salaryBasis:'salaryMonth'});
assert.equal(cashD2.cashRecoveryGross,0);assert.equal(cashD2.cashRecoveryReversed,50);assert.equal(cashD2.netCashRecovery,-50);assert.equal(cashD2.closingOutstanding,350);assert.equal(cashD2.refundTotal,0,'receipt correction alone is not a refund');
const refundExpense={id:'REF-1',date:'2026-12-03',category:'Staff Advance',amount:50,mode:'Cash',reference:'REFUND-50',staffId:'S-1',advanceId:'P-1',advanceAdjustmentKey:'RC-1',staffAdvanceReversal:true,advanceReversalId:'REV-C1'};
cashProjectionAdvance.adjustments[cashProjectionAdvance.adjustments.length-1].refundIssued=true;cashProjectionAdvance.adjustments[cashProjectionAdvance.adjustments.length-1].refundReference='REFUND-50';
const wrongAdvanceRefund={...refundExpense,id:'REF-WRONG-ADVANCE',advanceId:'P-WRONG'};
const wrongSourceRefund={...refundExpense,id:'REF-WRONG-SOURCE',advanceAdjustmentKey:'OTHER-SOURCE'};
const refundProjection=project({advances:[cashProjectionAdvance],expenses:[refundExpense,refundExpense,wrongAdvanceRefund,wrongSourceRefund],staff:[{id:'S-1',name:'A'}],fromDate:'2026-12-03',toDate:'2026-12-03',salaryBasis:'salaryMonth'});
assert.equal(refundProjection.refundCashOutflow,50);assert.equal(refundProjection.refundTotal,50);assert.equal(refundProjection.duplicateRefundRows,1,'duplicate valid refund ledger rows are not double-counted');assert.equal(refundProjection.refunds.length,1,'wrong advance and source adjustment IDs are rejected');assert.equal(refundProjection.issued,0,'refund ledger rows do not count as new advances');
const salaryProjectionAdvance={id:'P-2',staffId:'S-1',date:'2026-11-01',amount:500,mode:'Cash',reason:'Salary support',recoveredAmount:200,adjustments:[{id:'SAL-200',type:'salary-offset',date:'2026-11-30',salaryMonth:'2026-11',amount:200}]};
const novemberProjection=project({advances:[salaryProjectionAdvance],expenses:[],staff:[{id:'S-1',name:'A'}],fromDate:'2026-11-01',toDate:'2026-11-30',salaryBasis:'salaryMonth'});
assert.equal(novemberProjection.salaryOffsetGross,200);assert.equal(novemberProjection.salaryOffsetReversed,0);assert.equal(novemberProjection.closingOutstanding,300);assert.equal(novemberProjection.expectedClosingOutstanding,300);assert.equal(novemberProjection.reconciliationDifference,0);
salaryProjectionAdvance.adjustments.push({id:'SAL-REV-75',type:'salary-offset-reversal',date:'2026-12-05',amount:75,sourceAdjustmentKey:'SAL-200',sourceAdjustmentId:'SAL-200',sourceType:'salary-offset',reason:'Payroll correction'});
const decemberProjection=project({advances:[salaryProjectionAdvance],expenses:[],staff:[{id:'S-1',name:'A'}],fromDate:'2026-12-01',toDate:'2026-12-31',salaryBasis:'salaryMonth'});
assert.equal(decemberProjection.salaryOffsetGross,0);assert.equal(decemberProjection.salaryOffsetReversed,75);assert.equal(decemberProjection.netSalaryOffset,-75);assert.equal(decemberProjection.closingOutstanding,375);assert.equal(decemberProjection.expectedClosingOutstanding,375);assert.equal(decemberProjection.reconciliationDifference,0);

const undatedSalaryAdvance={id:'P-LEGACY',staffId:'S-1',date:'2026-11-01',amount:100,recoveredAmount:40,
  adjustments:[{salaryMonth:'2026-11',amount:40}]};
const undatedDay=project({advances:[undatedSalaryAdvance],expenses:[],staff:[{id:'S-1',name:'A'}],fromDate:'2026-11-30',toDate:'2026-11-30',salaryBasis:'postingDate'});
assert.equal(undatedDay.salaryOffsetGross,0,'undated legacy offsets must not be assigned an invented posting date');
assert.equal(undatedDay.salaryOffsets.length,0);
const undatedMonth=project({advances:[undatedSalaryAdvance],expenses:[],staff:[{id:'S-1',name:'A'}],fromDate:'2026-11-01',toDate:'2026-11-30',salaryBasis:'salaryMonth'});
assert.equal(undatedMonth.salaryOffsetGross,40,'legacy undated offsets remain included by their saved salary month');
assert.equal(undatedMonth.salaryOffsets[0].Date,'','report preserves the missing posting date');
assert.equal(undatedMonth.salaryOffsets[0].SalaryMonth,'2026-11');

console.log('PASS: shared Staff Advance daily/monthly projections reconcile cash recovery, corrections, salary allocation, reversals, refunds and closing balances.');

assert.match(app,/function staffAdvanceReportHtml\(\)[\s\S]*?buildStaffAdvancePeriodProjection\(/,
  'staff advance monthly reconciliation screen uses the shared projection');
assert.match(app,/Gross cash recoveries[\s\S]*?Cash recovery reversals[\s\S]*?Net cash recovery/,
  'screen separates gross receipts, reversal corrections and net recoveries');
assert.match(app,/Actual cash\/bank refunds[\s\S]*?Actual refunds appear only when the Owner confirmed/,
  'screen distinguishes a real cash/bank refund from a balance correction');
assert.match(app,/Expected closing balance:[\s\S]*?Calculated closing balance:[\s\S]*?Difference:/,
  'screen exposes the month-end reconciliation difference');

assert.match(app,/const advanceProjection=buildStaffAdvancePeriodProjection\(\{/,
  'daily business summary uses the shared advance projection');
assert.match(app,/Staff Advance Cash Refunds/,
  'daily cash flow includes real cash refunds separately');
assert.match(app,/Staff Advance Online \/ Bank Refunds/,
  'daily online/bank cash flow includes real refunds separately');
const dailyPdfStart=app.indexOf('async function exportDailyBusinessReportPdf(dateKey)');
const dailyPdfEnd=app.indexOf('async function exportDailyBusinessReportExcel(dateKey)',dailyPdfStart);
assert.ok(dailyPdfStart>=0&&dailyPdfEnd>dailyPdfStart,'daily PDF exporter exists');
const dailyPdfSource=app.slice(dailyPdfStart,dailyPdfEnd);
assert.ok(dailyPdfSource.includes("section('STAFF ADVANCE REVERSALS'"),
  'daily PDF displays dated reversal events in their own section');
assert.ok(dailyPdfSource.includes("section('ACTUAL STAFF ADVANCE REFUNDS'"),
  'daily PDF displays actual cash/bank refunds separately from balance corrections');

assert.match(app,/async function exportMonthlyBusinessReportPdf\(month=monthKey\(\)\)[\s\S]*?salaryBasis:'salaryMonth'/,
  'monthly PDF uses the shared salary-month advance projection');
assert.match(app,/const businessExpenses=expenses\.filter\(e=>!personal\.includes\(e\)&&e\.category!=='Staff Advance'\)/,
  'staff advance issue/refund ledger rows are excluded from ordinary operating expenses');
const monthlySectionCheckStart=app.indexOf('async function exportMonthlyBusinessReportPdf(month=monthKey())');
const monthlySectionCheckEnd=app.indexOf('function exportSalesExcel(',monthlySectionCheckStart);
assert.ok(monthlySectionCheckStart>=0&&monthlySectionCheckEnd>monthlySectionCheckStart,'monthly PDF exporter exists');
const monthlySectionCheckSource=app.slice(monthlySectionCheckStart,monthlySectionCheckEnd);
assert.ok(monthlySectionCheckSource.includes("section('STAFF ADVANCE REVERSALS'"),
  'monthly PDF lists non-cash correction events separately');
assert.ok(monthlySectionCheckSource.includes("section('ACTUAL STAFF ADVANCE REFUNDS'"),
  'monthly PDF lists real cash/bank refunds separately');
assert.match(app,/Closing balance at month end:/,
  'monthly PDF reports the selected month-end outstanding balance rather than current balance');

const monthlyPdfStart=app.indexOf('async function exportMonthlyBusinessReportPdf(month=monthKey())');
const monthlyPdfEnd=app.indexOf('function exportSalesExcel(',monthlyPdfStart);
assert.ok(monthlyPdfStart>=0&&monthlyPdfEnd>monthlyPdfStart,'monthly PDF exporter exists');
const monthlyPdfSource=app.slice(monthlyPdfStart,monthlyPdfEnd);
assert.match(monthlyPdfSource,/const advanceRows=advanceProjection\.issueRows\.map\(/,
  'monthly PDF issue rows are built from the shared projection');
assert.match(monthlyPdfSource,/const advanceIssueTableRows=advanceRows\.map\(/,
  'monthly PDF serializes its issue rows without rebuilding gross data');
assert.doesNotMatch(monthlyPdfSource,/const advanceRows=advances\.map\(/,
  'monthly PDF does not refer to a removed/independent gross advances array');
assert.match(monthlyPdfSource,/advanceProjection\.closingOutstanding/,
  'monthly PDF uses period-end, not current, staff advance outstanding');

const salesExcelStart=app.indexOf('function exportSalesExcel(fromDate=null,toDate=null)');
const salesExcelEnd=app.indexOf('function mergeWashDeskData(',salesExcelStart);
assert.ok(salesExcelStart>=0&&salesExcelEnd>salesExcelStart,'general sales Excel export exists');
const salesExcelSource=app.slice(salesExcelStart,salesExcelEnd);
assert.match(salesExcelSource,/buildStaffAdvancePeriodProjection\(\{[\s\S]*?salaryBasis:'postingDate'/,
  'general Excel export uses the shared period-aware ledger projection');
assert.match(salesExcelSource,/businessRows=expenseRows\.filter\(e=>!personalRows\.includes\(e\)&&e\.category!=='Staff Advance'&&e\.category!=='Salary'\)/,
  'Staff Advance and Salary rows are not counted as operating expenses');
assert.match(salesExcelSource,/salaryRows=expenseRows\.filter\(e=>e\.category==='Salary'\)/,
  'monthly Excel report derives a distinct staff salary payment list');
assert.match(salesExcelSource,/salaryPayments=salaryRows\.map\(/,
  'monthly Excel report retains dated salary payment and advance adjustment details');
assert.match(salesExcelSource,/exportWorkbook\(\{filename,sales,daily,purchases,expenses,salaryPayments,personalExpenses/,
  'monthly Excel exporter receives payroll separately from operating expenses');
assert.match(salesExcelSource,/advanceProjection\.cashRecoveryReversals/,
  'general Excel records cash-recovery reversal dates separately');
assert.match(salesExcelSource,/advanceProjection\.salaryOffsetReversals/,
  'general Excel records non-cash salary-offset reversals separately');
assert.match(salesExcelSource,/advanceProjection\.refunds/,
  'general Excel includes actual refund rows only from linked refund-ledger evidence');
assert.match(salesExcelSource,/advanceAdjustments,advanceRefunds\}\)/,
  'general Excel sends ledger events and refunds to the workbook exporter');
assert.match(app,/advanceAdjustments:report\.advanceAdjustments,advanceRefunds:report\.advanceRefunds/,
  'daily Excel receives the adjustment and refund rows from the same daily report projection');

assert.match(app,/STAFF ADVANCE SALARY OFFSETS/,
  'daily PDF renders a dedicated salary offset section');
assert.match(app,/STAFF ADVANCE REVERSALS/,
  'daily and monthly PDFs list reversals separately from source receipts and offsets');
assert.match(app,/const advanceReversals=advanceProjection\.reversalEvents/,
  'daily PDF receives only reversal events for the reversal table');
assert.match(app,/const advanceSalaryOffsets=advanceProjection\.salaryOffsets/,
  'daily PDF receives salary offset rows separately from cash recoveries');
