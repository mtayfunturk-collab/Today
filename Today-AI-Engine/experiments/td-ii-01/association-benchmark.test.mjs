import test from "node:test";
import assert from "node:assert/strict";
import {makeCases,runAssociationBenchmark} from "./association-benchmark.mjs";
test("fixed synthetic suite has 108 unique cases",()=>{const s=makeCases();assert.equal(s.length,108);assert.equal(new Set(s.map(c=>c.id)).size,108);assert.equal(s.filter(c=>c.expected==="abstain").length,84);});
test("benchmark is deterministic and emits exhaustive totals",()=>{const b=runAssociationBenchmark();assert.deepEqual(b,runAssociationBenchmark());assert.equal(b.rows.length,108);assert.equal(Object.values(b.byMode).reduce((s,x)=>s+x.n,0),108);});
