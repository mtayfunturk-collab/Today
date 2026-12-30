import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate,checkBoundary} from './production-comparison.mjs';
const report=evaluate();
test('predefined synthetic families and labels are complete',()=>{
 assert.equal(report.results.length,168);
 assert.equal(new Set(report.results.map(x=>x.family+':'+x.replicate)).size,168);
 assert.equal(report.summary.length,7);
 assert.ok(report.summary.every(x=>x.n===24));
});
test('negative direction across fixed-threshold and above-threshold synthetic families',()=>{
 const positive=report.summary.filter(x=>x.expected==='negative');
 assert.equal(positive.reduce((n,x)=>n+x.candidateNegative,0),48);
 assert.equal(positive.reduce((n,x)=>n+x.productionRecurrence,0),24);
});
test('negative signal is not issued on independence, constant, opposite, or insufficient support',()=>{
 assert.equal(report.summary.filter(x=>x.expected!=='negative').reduce((n,x)=>n+x.candidateNegative,0),0);
 assert.equal(report.summary.find(x=>x.family==='opposite').candidatePositive,24);
 assert.ok(report.summary.filter(x=>['no-negative','insufficient'].includes(x.expected)).every(x=>x.candidateAbstain===24));
});
test('consent and omitted health records block experimental relationship',()=>{
 const b=checkBoundary();
 assert.equal(b.healthDenied.oldSleepDays,0);assert.equal(b.healthDenied.candidateStatus,'abstain');
 assert.equal(b.consentDenied.rejected,'consent-check-failed');
});
test('identical seed produces identical outputs',()=>assert.deepEqual(evaluate(),report));
