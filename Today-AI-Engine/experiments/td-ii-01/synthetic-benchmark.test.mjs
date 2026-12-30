import test from "node:test";
import assert from "node:assert/strict";
import {makeCases,runBenchmark} from "./synthetic-benchmark.mjs";
test("predefined suite has 86 unique cases",()=>{
 const cases=makeCases(); assert.equal(cases.length,86); assert.equal(new Set(cases.map(x=>x.id)).size,86);
});
test("benchmark deterministic and all outcomes accounted for",()=>{
 const a=runBenchmark();assert.deepEqual(a,runBenchmark());
 for(const m of [a.adaptive,a.fixed]){
   assert.equal(m.directionalCases,72);
   assert.equal(m.guardedCases,14);
   assert.equal(m.directionalCorrect+m.directionalIncorrect+m.directionalAbstained,72);
   assert.equal(m.exactMatches,m.directionalCorrect+m.guardedCorrect);
 }
 assert.equal(a.byMode.reduce((sum,x)=>sum+x.n,0),86);
});
test("all guard cases are preserved by both methods",()=>{
 const a=runBenchmark();
 assert.equal(a.adaptive.guardedCorrect,14);
 assert.equal(a.fixed.guardedCorrect,14);
});
test("benchmark includes recent shift and value-dependent missingness",()=>{
 const a=runBenchmark();
 assert.equal(a.byMode.find(m=>m.mode==="recent-shift").n,12);
 assert.equal(a.byMode.find(m=>m.mode==="value-dependent-missing").n,12);
});
