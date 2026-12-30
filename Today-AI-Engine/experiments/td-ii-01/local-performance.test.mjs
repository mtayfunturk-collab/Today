import test from "node:test";
import assert from "node:assert/strict";
import {runPerformance} from "./local-performance.mjs";
test("local performance protocol exercises all eight bounded fixtures",()=>{
 const p=runPerformance({warmup:1,repetitions:3});assert.equal(p.results.length,8);
 for(const x of p.results){assert.equal(x.repetitions,3);assert.ok(Number.isFinite(x.medianMs)&&x.medianMs>=0);assert.ok(x.maxMs>=x.p95Ms&&x.p95Ms>=x.medianMs);assert.ok(x.inputBytes>0&&x.outputBytes>0);}
 assert.throws(()=>runPerformance({warmup:0,repetitions:3}),/bad benchmark options/);
});
