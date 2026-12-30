import test from "node:test";
import assert from "node:assert/strict";
import {observeGuardedMultiscale as scale} from "./guarded-multiscale.mjs";
import {observeGuardedContext as context} from "./guarded-context.mjs";
import {reviewFeedbackPreference as review} from "./reviewed-feedback.mjs";
import {makeNewCases} from "./hardened-benchmark.mjs";
import {makeCases as contextCases} from "./contextual-benchmark.mjs";
import {makeCases as feedbackCases} from "./feedback-benchmark.mjs";
import {runV72Benchmark} from "./guarded-v72-benchmark.mjs";
const s=m=>makeNewCases().find(c=>c.mode===m).input,c=m=>contextCases().find(c=>c.mode===m).input,f=m=>feedbackCases().find(c=>c.mode===m).input;
test("slow pattern can be surfaced for exploration but not promoted to confirmed",()=>{
 const cases=makeNewCases().filter(c=>c.mode==="slow-shared-pattern");
 const results=cases.map(c=>scale(c.input).pairs.find(p=>p.metrics.join("|")==="core0|health0"));
 assert.ok(results.some(r=>r.scale?.status==="exploratory-slow-pattern"));
 for(const r of results.filter(r=>r.scale?.status==="exploratory-slow-pattern")){assert.equal(r.status,"abstain");assert.equal(Object.hasOwn(r,"direction"),false);}
});
test("strong known daily relation is preserved",()=>assert.equal(scale(s("linked-positive")).pairs.find(p=>p.metrics.join("|")==="core0|health0").status,"observed-association"));
test("value-dependent missingness does not create a confirmed relationship at low coverage",()=>{
 for(const c of makeNewCases().filter(c=>c.mode==="value-dependent-missingness"))assert.notEqual(scale(c.input).pairs.find(p=>p.metrics.join("|")==="core0|health0").status,"observed-association");
});
test("invalid inputs and original noncandidate abstentions stay invalid or abstaining",()=>{assert.equal(scale({...s("linked-positive"),synthetic:false}).status,"invalid-input");assert.equal(scale(s("sparse-linked")).pairs.find(p=>p.metrics.join("|")==="core0|health0").status,"abstain");});
test("quadratic common driver raises sensitivity in at least one fixture",()=>{const r=context(c("nonlinear-common-driver"));assert.equal(r.status,"context-sensitivity-flag");assert.equal(r.limitation,"unmeasured-context-not-excluded-no-causal-attribution");});
test("unmeasured context acknowledged even when relation retains",()=>{const r=context(c("irrelevant-observed-context"));assert.equal(r.limitation,"unmeasured-context-not-excluded-no-causal-attribution");assert.equal(Object.hasOwn(r,"cause"),false);});
test("context input rejects non-synthetic and symbolic",()=>{const a=c("nonlinear-common-driver");assert.equal(context({...a,synthetic:false}).status,"invalid-input");assert.equal(context({...a,context:{...a.context,kind:"sky"}}).status,"invalid-input");});
test("adaptation is a proposal, not applied without matching review",()=>{const request=f("stable-4.5"),r=review({request,approval:null});assert.equal(r.status,"review-required");assert.equal(r.activeThreshold,3.5);assert.equal(review({request,approval:r.proposal}).activeThreshold,4.5);});
test("date, feedback edits, metric mismatch and reset invalidate review",()=>{const request=f("stable-4.5"),p=review({request,approval:null}).proposal;const edited=structuredClone(request);edited.feedback[0].score+=.01;
 for(const r of [edited,{...request,asOf:"2026-11-01"},{...request,mode:"reset"}])assert.equal(review({request:r,approval:p}).activeThreshold,3.5);
 assert.equal(review({request,approval:{...p,metric:"wrong"}}).activeThreshold,3.5);
});
test("review fingerprint deterministic under reordered feedback; no raw entries returned",()=>{const request=f("stable-4"),a=review({request,approval:null});assert.deepEqual(a,review({request:{...request,feedback:[...request.feedback].reverse()},approval:null}));assert.equal(JSON.stringify(a).includes("feedback"),false);});
test("combined benchmark preserves separate labels and counts",()=>{const r=runV72Benchmark();assert.equal(r.scale.regression.n,192);assert.equal(r.scale.newScored.n,128);assert.equal(r.feedback.n,120);assert.equal(r.feedback.automaticChanges,0);assert.equal(r.feedback.staleChanges,0);assert.equal(r.feedback.resetChanges,0);});

test("approval stops automatic suppression but cannot certify future preference truth",()=>{
 const r=runV72Benchmark().feedback.stress;assert.equal(r.n,24);assert.equal(r.labels,288);
 assert.equal(r.unapprovedMatches,288);assert.equal(r.approvedMatches,96);
});
