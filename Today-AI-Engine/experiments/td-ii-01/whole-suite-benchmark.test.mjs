import test from "node:test";
import assert from "node:assert/strict";
import {runInventory,makeFamilyCases,runFamilyStress} from "./whole-suite-benchmark.mjs";
import {observeIntegratedAssociation as observe} from "./integrated-association.mjs";
test("inventory replays historical suites, never pools incompatible targets",()=>{
 const r=runInventory();
 assert.deepEqual(Object.keys(r),["personal","change","trend","association","context","feedback"]);
 assert.equal(r.personal.adaptive.exactMatches,81);assert.equal(r.change.newSynthetic.v02.matches,110);
 assert.equal(r.trend.newSynthetic.v03,133);assert.equal(r.association.total.v04,108);
 assert.equal(r.context.scored.matches,77);assert.equal(r.feedback.total.decisionMatches,120);
});
test("new family stress uses 192 unique fixtures with nine possible pairs each",()=>{
 const c=makeFamilyCases();assert.equal(c.length,192);assert.equal(new Set(c.map(x=>x.id)).size,192);
 const r=runFamilyStress();assert.equal(r.total.pairs,1728);assert.equal(r.total.expectedPositive,64);
 assert.equal(r.total.families,192);assert.deepEqual(r,runFamilyStress());
});
test("positive affine transforms do not change association labels on rescaled fixture",()=>{
 const c=makeFamilyCases().find(x=>x.expectedPair!==null).input;
 const a=observe(c),b=observe({...c,series:c.series.map((s,i)=>({...s,history:s.history.map(r=>({...r,value:r.value*(i+1)+20}))}))});
 assert.deepEqual(a.pairs.map(p=>[p.metrics,p.status,p.direction]),b.pairs.map(p=>[p.metrics,p.status,p.direction]));
});
test("six metric maximum and 366 row maximum are enforced",()=>{
 const c=makeFamilyCases()[0].input;assert.equal(observe(c).pairs.length,9);
 assert.equal(observe({...c,series:[...c.series,{...c.series[0],id:"extra"}]}).status,"invalid-input");
 assert.equal(observe({...c,series:[{...c.series[0],history:Array(367).fill(c.series[0].history[0])},...c.series.slice(1)]}).status,"invalid-input");
});
