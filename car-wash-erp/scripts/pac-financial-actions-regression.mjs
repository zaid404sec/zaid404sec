import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const helperStart = app.indexOf('function expenseIsVoided(expense){');
const helperEnd = app.indexOf('function expenses(){', helperStart);
assert.ok(helperStart >= 0 && helperEnd > helperStart, 'actual expense active/void handlers exist');
const actualSource = app.slice(helperStart, helperEnd);

const makeHarness = ({ saveResult = true } = {}) => {
  const scope = {
    db: {
      business: { name: 'Prime Auto Care Owner' },
      expenses: [
        { id: 'expense-1', date: '2026-12-30', category: 'Electricity', expenseType: 'business', amount: 1200, paidTo: 'Utility', mode: 'Cash', note: 'Shop electricity' },
        { id: 'salary-1', date: '2026-12-30', category: 'Salary', amount: 8000, staffId: 'staff-1' },
        { id: 'advance-1', date: '2026-12-30', category: 'Staff Advance', amount: 500, staffId: 'staff-1' },
        { id: 'already-void', date: '2026-12-29', category: 'Repairs', amount: 250, voidedAt: 100, voidReason: 'Duplicate entry', voidedBy: 'Owner', status: 'voided' }
      ]
    },
    forms: {},
    notices: [],
    saveCalls: 0,
    renderCalls: 0,
    closeCalls: 0,
    expenseMonthFilter: '2026-12',
    openModal(title, markup) {
      scope.modal = { title, markup };
    },
    document: {
      getElementById(id) {
        if (!scope.forms[id]) {
          scope.forms[id] = {
            submitHandler: null,
            addEventListener(type, handler) {
              if (type === 'submit') this.submitHandler = handler;
            }
          };
        }
        return scope.forms[id];
      }
    },
    FormData: class {
      constructor(form) { this.values = form.values || {}; }
      get(key) { return this.values[key] ?? null; }
    },
    snapshotDatabase() { return structuredClone(scope.db); },
    restoreDatabase(snapshot) { scope.db = snapshot; },
    save() { scope.saveCalls += 1; return saveResult; },
    notify(message) { scope.notices.push(String(message)); },
    closeModal() { scope.closeCalls += 1; },
    render() { scope.renderCalls += 1; },
    monthKey(value) { return String(value || '').slice(0, 7); },
    INR(value) { return '₹' + Number(value || 0).toFixed(2); },
    esc(value) { return String(value ?? ''); }
  };
  const helpers = new Function('scope', 'with(scope){' + actualSource + '; return {expenseIsVoided,activeExpenses,voidExpenseForm};}')(scope);
  return { scope, helpers };
};

// A valid void uses the actual application handler, retains the source entry,
// stores actor/reason/time, and removes it from all active expense collections.
{
  const { scope, helpers } = makeHarness();
  const original = scope.db.expenses.find(row => row.id === 'expense-1');
  helpers.voidExpenseForm('expense-1');
  assert.equal(scope.modal.title, 'Void expense entry');
  assert.ok(scope.modal.markup.includes('void-expense-form'));
  const form = scope.forms['void-expense-form'];
  assert.equal(typeof form.submitHandler, 'function');
  form.submitHandler({
    preventDefault() {},
    currentTarget: { values: { reason: 'Duplicate supplier expense entry' } }
  });
  const saved = scope.db.expenses.find(row => row.id === 'expense-1');
  assert.ok(saved, 'void retains the original expense record');
  assert.equal(saved.id, original.id);
  assert.equal(saved.amount, 1200, 'original amount remains in history');
  assert.equal(saved.status, 'voided');
  assert.ok(saved.voidedAt > 0);
  assert.equal(saved.voidedBy, 'Prime Auto Care Owner');
  assert.equal(saved.voidReason, 'Duplicate supplier expense entry');
  assert.equal(saved.voidHistory.length, 1);
  assert.equal(saved.voidHistory[0].before.amount, 1200);
  assert.deepEqual(helpers.activeExpenses().map(row => row.id), ['salary-1', 'advance-1'],
    'voided entry is excluded from active expense records');
  assert.equal(scope.saveCalls, 1);
  assert.equal(scope.closeCalls, 1);
  assert.equal(scope.renderCalls, 1);
  assert.ok(scope.notices.some(message => message.includes('active cash-out totals were recalculated')));
  helpers.voidExpenseForm('expense-1');
  assert.equal(scope.saveCalls, 1, 'a second void attempt does not save twice');
}

// Missing/short reason must not mutate the ledger.
{
  const { scope, helpers } = makeHarness();
  helpers.voidExpenseForm('expense-1');
  scope.forms['void-expense-form'].submitHandler({
    preventDefault() {},
    currentTarget: { values: { reason: 'bad' } }
  });
  const expense = scope.db.expenses.find(row => row.id === 'expense-1');
  assert.equal(expense.status, undefined);
  assert.equal(expense.voidedAt, undefined);
  assert.equal(scope.saveCalls, 0);
  assert.ok(scope.notices.some(message => message.includes('at least five characters')));
}

// If save fails, the exact original state is restored.
{
  const { scope, helpers } = makeHarness({ saveResult: false });
  const before = structuredClone(scope.db.expenses);
  helpers.voidExpenseForm('expense-1');
  scope.forms['void-expense-form'].submitHandler({
    preventDefault() {},
    currentTarget: { values: { reason: 'Incorrect expense entered twice' } }
  });
  assert.deepEqual(scope.db.expenses, before);
  assert.equal(scope.closeCalls, 0);
  assert.equal(scope.renderCalls, 0);
  assert.ok(scope.notices.some(message => message.includes('original ledger entry remains active')));
}

// Salary and staff advances are intentionally handled only in Staff workflows.
{
  const { scope, helpers } = makeHarness();
  helpers.voidExpenseForm('salary-1');
  helpers.voidExpenseForm('advance-1');
  assert.equal(scope.forms['void-expense-form'], undefined);
  assert.equal(scope.saveCalls, 0);
  assert.equal(scope.notices.length, 2);
}

// Active financial totals and exports must read only non-voided expenses.
assert.match(app, /function expenseIsVoided\(expense\)/);
assert.match(app, /function activeExpenses\(\)\{return \(db\.expenses\|\|\[\]\)\.filter\(expense=>!expenseIsVoided\(expense\)\);/);
assert.match(app, /const businessExpenses=activeExpenses\(\)\.filter/);
assert.match(app, /todayExp=activeExpenses\(\)\.filter[\s\S]*monthExp=activeExpenses\(\)\.filter/);
assert.match(app, /const rows=activeExpenses\(\)\.filter\(e=>e\.category==='Salary'/);
assert.match(app, /const salaryRows=activeExpenses\(\)\.filter\(e=>e\.category==='Salary'/);
assert.match(app, /ex=activeExpenses\(\)\.filter\(e=>monthKey\(e\.date\)===m\)/);
assert.match(app, /const dayExpenses=activeExpenses\(\)\.filter\(e=>inDay\(e\.date\)\)/);
assert.match(app, /const expenses=activeExpenses\(\)\.filter\(e=>monthKey\(e\.date\)===m\)/);
assert.match(app, /expenseRows=activeExpenses\(\)\.filter\(e=>inRange\(e\.date\)\)/);
assert.match(app, /if\(b\.dataset\.deleteExpense\)\{voidExpenseForm\(b\.dataset\.deleteExpense\);return\}/);
assert.match(app, /Voided expense history/);
assert.match(app, /Voided expenses are locked as historical records/);

console.log('PASS: actual expense void handler, required reason, duplicate guard, salary/advance protection, save rollback and active-total exclusion.');
console.log('NOTE: this source harness uses controlled storage/DOM dependencies; it is not a physical Android/Windows ledger acceptance test.');
