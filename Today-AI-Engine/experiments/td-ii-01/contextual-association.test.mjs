import test from "node:test";
import assert from "node:assert/strict";
import {observeContextualAssociation as assess} from "./contextual-association.mjs";
import {makeCases,runContextBenchmark} from "./contextual-benchmark.mjs";
const req=mode=>structuredClone(makeCases().find(c=>c.mode===mode).input);
// Deterministic balanced fixtures, separate from benchmark seeds.
function balanced(reversal){
 const n=reversal?81:55,period=reversal?40:27;
 const d=i=>new Date(Date.UTC(2026,1,1+i)).toISOString().slice(0,10);
 let a=[],b=[],c=[],x=0,y=0,z=0;
 for(let i=0;i<n;i++){
  const j=i%period,w=reversal?j%5-2:j%3-1;
  const u=reversal?Math.floor(j/5)%4-1.5:Math.floor(j/3)%3-1;
  const v=Math.floor(j/9)%3-1;
  x+=2*w+u;y+=2*w+(reversal?-u:v);z+=w;
  a.push({day:d(i),value:x});b.push({day:d(i),value:y});c.push({day:d(i),value:z});
 }
 return {synthetic:true,asOf:d(n),lookbackDays:n,series:[{id:"a",domain:"core",history:a},{id:"b",domain:"health",history:b}],context:{id:"ctx",kind:"synthetic-numeric-context",history:c}};
}
test("same-day association retained with measured context",()=>assert.equal(assess(req("retained-positive")).status,"association-retained"));
test("negative relation retained",()=>{const r=assess(req("retained-negative"));assert.equal(r.status,"association-retained");assert.equal(r.direction,"negative");});
test("common driver attenuation does not become causal claim",()=>{const r=assess(balanced(false));assert.equal(r.status,"context-sensitive");assert.equal(r.reason,"adjusted-association-attenuated");assert.equal("cause" in r,false);});
test("direction reversal reported as sensitivity",()=>{const r=assess(balanced(true));assert.equal(r.status,"context-sensitive");assert.equal(r.reason,"adjusted-direction-reversal");});
test("sparse context is not imputed",()=>{const r=assess(req("sparse-context"));assert.equal(r.reason,"insufficient-context-support");assert.equal(r.evidence.alignedTripleChanges,0);});
test("constant and collinear context abstain",()=>{assert.equal(assess(req("constant-context")).reason,"constant-change-series");assert.equal(assess(req("collinear-context")).reason,"context-collinearity");});
test("unrelated raw pair remains inconclusive",()=>assert.equal(assess(req("unrelated")).status,"abstain"));
test("missing measured common context does not imply causal interpretation",()=>{const r=assess(req("irrelevant-observed-context"));assert.equal(r.status,"association-retained");assert.equal("causal" in r,false);});
test("context duplicate, invalid calendar, future and invalid values rejected",()=>{
 const base=req("common-driver");const row=base.context.history[0];
 for(const h of [[row,row],[{...row,day:base.asOf}],[{...row,day:"2026-02-30"}],[{...row,value:Infinity}],[{...row,value:"1"}]])
  assert.equal(assess({...base,context:{...base.context,history:h}}).status,"invalid-input");
});
test("rejects non-synthetic requests, unknown context and symbolic input",()=>{
 const a=req("common-driver");assert.equal(assess({...a,synthetic:false}).status,"invalid-input");
 assert.equal(assess({...a,context:{...a.context,kind:"sky"}}).status,"invalid-input");
 a.series[0].domain="sky";assert.equal(assess(a).status,"invalid-input");
});
test("order invariant and no raw data in output",()=>{const a=req("common-driver"),b=JSON.stringify(a),r=assess(a);assert.equal(JSON.stringify(a),b);assert.deepEqual(r,assess({...a,series:[...a.series].reverse()}));assert.equal(JSON.stringify(r).includes(a.context.history[0].day),false);});
test("fixed suite is deterministic and stresses two blind spots separately",()=>{const cases=makeCases();assert.equal(cases.length,120);assert.equal(new Set(cases.map(c=>c.id)).size,120);assert.equal(cases.filter(c=>c.expected==="stress-only").length,24);assert.deepEqual(runContextBenchmark(),runContextBenchmark());});

test("strong common driver triggers collinearity guard without weakening thresholds",()=>assert.equal(assess(req("common-driver")).reason,"context-collinearity"));
