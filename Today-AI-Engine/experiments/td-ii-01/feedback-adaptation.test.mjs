import test from "node:test";
import assert from "node:assert/strict";
import {calibrateHighlightPreference as calibrate,observeWithFeedbackPreference as observe} from "./feedback-adaptation.mjs";
import {observeTrendAware} from "./trend-aware-baseline.mjs";
import {makeCases,runFeedbackBenchmark} from "./feedback-benchmark.mjs";
const req=mode=>structuredClone(makeCases().find(c=>c.mode===mode).input);
test("stable preference selects bounded candidate",()=>{for(const [mode,want] of [["stable-4",4],["stable-4.5",4.5]]){const r=calibrate(req(mode));assert.equal(r.status,"adapted");assert.equal(r.threshold,want);}});
test("recent conflicting feedback falls back to default without retuning",()=>{const r=calibrate(req("changed-preference"));assert.equal(r.threshold,3.5);assert.equal(r.status,"default");});
test("one anomalous useful rating blocks suppression",()=>assert.equal(calibrate(req("one-wrong-rating")).threshold,3.5));
test("sparse, expired and one-sided signals cannot tune",()=>{for(const mode of ["insufficient","expired","all-useful"])assert.equal(calibrate(req(mode)).threshold,3.5);});
test("opt-out and reset do not retain preference",()=>{for(const mode of ["disabled","reset"])assert.equal(calibrate(req(mode)).threshold,3.5);});
test("invalid feedback rejects duplicates, future dates, wrong metric, invalid score and extra fields",()=>{
 const a=req("stable-4");const row=a.feedback[0];
 for(const feedback of [[row,row],[{...row,day:a.asOf}],[{...row,metric:"other"}],[{...row,score:NaN}],[{...row,score:3.5}],[{...row,rating:"x"}],[{...row,note:"raw"}]])
  assert.equal(calibrate({...a,feedback}).status,"invalid-input");
});
test("only synthetic Core permitted, no health or symbolic tuning",()=>{const a=req("stable-4");for(const domain of ["health","sky","radio"])assert.equal(calibrate({...a,domain}).status,"invalid-input");assert.equal(calibrate({...a,synthetic:false}).status,"invalid-input");});
test("feedback ordering does not affect preference; no input mutation",()=>{const a=req("stable-4"),s=JSON.stringify(a);const r=calibrate(a);assert.equal(JSON.stringify(a),s);assert.deepEqual(r,calibrate({...a,feedback:[...a.feedback].reverse()}));});
const d=i=>new Date(Date.UTC(2026,8,1+i)).toISOString().slice(0,10);
function call(current,mode="stable-4.5"){
 const {asOf,...a}=req(mode);
 const baselineInput={history:Array.from({length:30},(_,i)=>({day:d(i+30),value:10+[-1,0,1][i%3]})),current:{day:asOf,value:current},lookbackDays:30};
 return {baselineInput,...a};
}
test("observation unchanged; only highlight can differ",()=>{
 const a=call(16),r=observe(a);assert.deepEqual(r.observation,observeTrendAware(a.baselineInput));
 assert.equal(r.observation.direction,"above-baseline");assert.equal(r.highlight,false);
 const b=observe({...a,mode:"default"});assert.deepEqual(b.observation,r.observation);assert.equal(b.highlight,true);
});
test("strong deviations preserved; normal values never highlighted",()=>{assert.equal(observe(call(25)).highlight,true);assert.equal(observe(call(10)).highlight,false);});
test("abstention and invalid baseline never become highlight",()=>{
 const a=call(null);assert.equal(observe(a).observation.status,"abstain");assert.equal(observe(a).highlight,false);
 const b=call(20);b.baselineInput.history.push(b.baselineInput.history[0]);assert.equal(observe(b).observation.status,"invalid-input");assert.equal(observe(b).highlight,false);
});
test("fixed chronological benchmark has distinct cases and deterministic outputs",()=>{const c=makeCases();assert.equal(c.length,120);assert.equal(new Set(c.map(x=>x.id)).size,120);assert.deepEqual(runFeedbackBenchmark(),runFeedbackBenchmark());});

test("later evaluation is not part of feedback and stress cases are explicitly separate",()=>{
 for(const c of makeCases()){
  assert.ok(c.input.feedback.every(r=>r.day<c.input.asOf));
  assert.ok(c.later.every(r=>r.day>=c.input.asOf));
 }
 const r=runFeedbackBenchmark();assert.equal(r.stress.n,24);
 assert.equal(r.stress.evaluationN,288);
 assert.ok(r.stress.fixedMatches>r.stress.adaptiveMatches);
});
test("negative deviations use the same bounded highlight threshold",()=>{
 const a=call(4),r=observe(a);assert.equal(r.observation.direction,"below-baseline");assert.equal(r.highlight,false);
 assert.equal(observe({...a,mode:"default"}).highlight,true);
});
