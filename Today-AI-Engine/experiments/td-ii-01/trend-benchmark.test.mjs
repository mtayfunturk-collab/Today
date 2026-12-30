import test from "node:test";
import assert from "node:assert/strict";
import {makeTrendCases,runTrendBenchmark} from "./trend-benchmark.mjs";
test("new synthetic benchmark has distinct IDs and fixed groups",()=>{
 const cases=makeTrendCases(); assert.equal(cases.length,137);assert.equal(new Set(cases.map(c=>c.id)).size,137);
 assert.deepEqual(Object.fromEntries(["direction","uncertainty","guard"].map(g=>[g,cases.filter(c=>c.group===g).length])),{direction:90,uncertainty:30,guard:17});
});
test("benchmark is deterministic and preserves all standard guards",()=>{
 const a=runTrendBenchmark();assert.deepEqual(a,runTrendBenchmark());for(const group of [a.regressionV01,a.regressionV02,a.newSynthetic])assert.equal(group.groups.guard.v03,group.groups.guard.n);
});
