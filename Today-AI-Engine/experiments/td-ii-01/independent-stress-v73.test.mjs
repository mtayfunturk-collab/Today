import test from "node:test";
import assert from "node:assert/strict";
import {newPairCases,newContextCases,newFeedbackCases,runIndependentStress} from "./independent-stress-v73.mjs";
test("new fixed seed set has unique case identifiers and separate scored/stress categories",()=>{
 const p=newPairCases(),c=newContextCases(),f=newFeedbackCases();
 assert.equal(p.length,192);assert.equal(p.filter(x=>x.scored).length,96);assert.equal(c.length,144);assert.equal(f.length,96);
 const ids=[...p,...c,...f].map(x=>x.id);assert.equal(new Set(ids).size,ids.length);
});
test("independent stress does not produce unapproved or expired preference",()=>{
 const r=runIndependentStress();assert.equal(r.feedback.total.automatic,0);assert.equal(r.feedback.total.stale,0);assert.equal(r.feedback.total.reset,0);
 assert.equal(r.pairs.scored.pairs,864);assert.equal(r.pairs.scored.expected,48);
 assert.ok(r.context.rows.every(x=>x.limitation==="unmeasured-context-not-excluded-no-causal-attribution"));
});
