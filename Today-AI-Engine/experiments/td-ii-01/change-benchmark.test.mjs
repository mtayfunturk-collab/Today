import test from "node:test";
import assert from "node:assert/strict";
import {makeHoldout,runChangeBenchmark} from "./change-benchmark.mjs";
test("separate holdout contains 137 unique prespecified cases",()=>{
 const c=makeHoldout();assert.equal(c.length,137);assert.equal(new Set(c.map(x=>x.id)).size,137);
});
test("previous and holdout results are deterministic, all cases counted",()=>{
 const r=runChangeBenchmark();assert.deepEqual(r,runChangeBenchmark());
 for(const [suite,n,g] of [[r.regression,86,14],[r.holdout,137,17]]){
   for(const key of ["v01","v02"]){
     assert.equal(suite[key].n,n);assert.equal(suite[key].guardCases,g);
     assert.equal(suite[key].guardMatches,g);
     assert.equal(suite[key].matches,suite[key].directionMatches+suite[key].guardMatches);
   }
   assert.equal(suite.byMode.reduce((sum,m)=>sum+m.n,0),n);
 }
});
test("no recent reference selected for stable or single-outlier holdout scenarios",()=>{
 const r=runChangeBenchmark().holdout;
 for(const mode of ["stable","recent-single-outlier","recent-sparse-up"])
   assert.equal(r.byMode.find(x=>x.mode===mode).recentSelected,0);
});
