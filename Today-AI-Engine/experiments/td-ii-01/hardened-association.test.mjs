import test from "node:test";
import assert from "node:assert/strict";
import {observeHardenedAssociation as hardened} from "./hardened-association.mjs";
import {observeIntegratedAssociation as prior} from "./integrated-association.mjs";
import {makeFamilyCases} from "./whole-suite-benchmark.mjs";
import {makeNewCases,runHardenedBenchmark} from "./hardened-benchmark.mjs";
test("the prior false relationship is blocked by the confirmation step",()=>{
 const c=makeFamilyCases().find(c=>c.id==="persistent-increments-46056"),a=prior(c.input),b=hardened(c.input);
 assert.equal(a.pairs.filter(p=>p.status==="observed-association").length,1);
 assert.equal(b.pairs.filter(p=>p.status==="observed-association").length,0);
 assert.equal(b.pairs.find(p=>p.confirmation).reason,"association-not-robust-to-differencing");
});
test("invalid input and non-candidate abstentions are not promoted",()=>{
 const c=makeFamilyCases()[0].input;
 assert.deepEqual(hardened({...c,synthetic:false}),prior({...c,synthetic:false}));
 const a=prior(c),b=hardened(c);
 for(let i=0;i<a.pairs.length;i++)if(a.pairs[i].status!=="observed-association")assert.deepEqual(b.pairs[i],a.pairs[i]);
});
test("new known positive and negative linked examples remain confirmed",()=>{
 for(const mode of ["linked-positive","linked-negative"]){
 const c=makeNewCases().find(r=>r.mode===mode),r=hardened(c.input);
 assert.equal(r.pairs.find(p=>p.metrics.join("|")===c.expected.pair).direction,c.expected.direction);
 }
});
test("no raw dates or histories emitted; input order invariant",()=>{
 const c=makeNewCases().find(r=>r.mode==="linked-positive"),input=c.input,s=JSON.stringify(input),r=hardened(input);
 assert.deepEqual(r,hardened({...input,series:[...input.series].reverse()}));assert.equal(JSON.stringify(input),s);
 assert.equal(JSON.stringify(r).includes(input.asOf),false);assert.equal(JSON.stringify(r).includes("history"),false);
});
test("sparse observations are not imputed by second difference confirmation",()=>{
 const c=makeNewCases().find(r=>r.mode==="sparse-linked"),r=hardened(c.input);
 assert.equal(r.pairs.find(p=>p.metrics.join("|")==="core0|health0").status,"abstain");
});
test("new scenarios use separate seeds; stress cases unscored",()=>{
 const c=makeNewCases();assert.equal(c.length,256);assert.equal(new Set(c.map(r=>r.id)).size,256);
 assert.equal(c.filter(r=>r.stressOnly).length,128);
 const r=runHardenedBenchmark();assert.equal(r.regression.scored.families,192);assert.equal(r.historical.scored.families,108);assert.equal(r.newSynthetic.scored.families,128);
});

test("confirmation does not contain a direction when abstaining and uses family size",()=>{
 const c=makeFamilyCases().find(c=>c.id==="persistent-increments-46056"),r=hardened(c.input).pairs.find(p=>p.confirmation);
 assert.equal(Object.hasOwn(r,"direction"),false);
 assert.equal(r.confirmation.evidence.candidatePairCount,9);
 assert.equal(r.confirmation.evidence.pooledThreshold,.75);
});
test("hidden common driver remains an association, not causal attribution",()=>{
 const c=makeNewCases().find(r=>r.mode==="shared-hidden-driver"),r=hardened(c.input).pairs.find(p=>p.metrics.join("|")==="core0|health0");
 assert.equal(r.status,"observed-association");assert.equal(Object.hasOwn(r,"cause"),false);
});
