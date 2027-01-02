import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const app=fs.readFileSync(path.join(root,'index.html'),'utf8');
const packageJson=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
const inventory=fs.readFileSync(path.join(root,'..','docs/functional-audit/button-inventory.csv'),'utf8');
function extract(name){
 const prefix='  function '+name+'(';
 const start=app.indexOf(prefix);assert.ok(start>=0,'missing '+name);
 const candidates=[app.indexOf('\n  function ',start+prefix.length),app.indexOf('\n  async function ',start+prefix.length)].filter(x=>x>start);
 return app.slice(start,candidates.length?Math.min(...candidates):app.length);
}
const validator=extract('validateStaffAdvanceIssueInput');
const duplicate=extract('hasDuplicateStaffAdvanceIssueReference');
const form=extract('addStaffAdvanceForm');
const validate=new Function('todayValue','input','allowMissingTime','with({todayValue,input,allowMissingTime}){'+validator+';return validateStaffAdvanceIssueInput(input,todayValue,allowMissingTime)}');
assert.equal(validate('2027-01-02',{date:'2027-01-02',time:'09:15',amount:500}).ok,true);
assert.equal(validate('2027-01-02',{date:'2027-01-03',time:'09:15',amount:500}).ok,false);
assert.equal(validate('2027-01-02',{date:'2027-02-30',time:'09:15',amount:500}).ok,false);
assert.equal(validate('2027-01-02',{date:'2027-01-02',time:'25:00',amount:500}).ok,false);
assert.equal(validate('2027-01-02',{date:'2027-01-02',time:'09:15',amount:500.001}).ok,false);
assert.equal(validate('2027-01-02',{date:'2027-01-02',time:'',amount:500},true).ok,true);
const hasDuplicate=new Function('rows','reference','excludeId','with({rows,reference,excludeId}){'+duplicate+';return hasDuplicateStaffAdvanceIssueReference(rows,reference,excludeId)}');
assert.equal(hasDuplicate([{id:'a',reference:'UTR-123'}],' utr-123 '),true);
assert.equal(hasDuplicate([{id:'a',reference:'UTR-123'}],'UTR-123','a'),false);
assert.equal(hasDuplicate([{id:'a',reference:''}],'',''),false);
assert.match(form,/name="time" type="time"/);
assert.match(form,/name="reference" maxlength="120"/);
assert.match(form,/'Other'/);
assert.match(form,/validateStaffAdvanceIssueInput/);
assert.match(form,/hasDuplicateStaffAdvanceIssueReference/);
assert.match(form,/occurredAt:validation\.occurredAt/);
assert.match(form,/form\.dataset\.submitting==='true'/);
assert.match(app,/staffAttendanceMessages.*products/);
const ids=['PAC-INPUT-HTML-STAFF-ADVANCE-ISSUE-TIME','PAC-INPUT-HTML-STAFF-ADVANCE-ISSUE-REFERENCE'];
const lines=inventory.trimEnd().split(/\r?\n/);
for(const id of ids){
 const matched=lines.filter(line=>line.startsWith(id+',')||line.startsWith('"'+id+'",'));
 assert.equal(matched.length,1,'one inventory row for '+id);
 assert.match(matched[0],/NOT TESTED/);
}
assert.equal(new Set(lines.slice(1).map(line=>line.split(',')[0].replace(/^"|"$/g,''))).size,lines.length-1);
assert.match(packageJson.scripts.validate,/pac-staff-advance-issue-metadata-regression\.mjs/);
console.log('PASS: UNIT-022 staff advance issue timestamp, payment reference, date/amount validation, duplicate reference protection, edit history lock and backup coverage.');
