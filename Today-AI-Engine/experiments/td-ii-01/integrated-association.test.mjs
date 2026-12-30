import test from "node:test";
import assert from "node:assert/strict";
import {observeIntegratedAssociation as observe,rankCorrelation} from "./integrated-association.mjs";
const day=i=>new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10);
const rows=fn=>Array.from({length:60},(_,i)=>({day:day(i),value:fn(i)}));
const x=rows(i=>i%7+Math.floor(i/7));
const req=(a=x,b=rows(i=>2*x[i].value),extra=[])=>({synthetic:true,asOf:day(60),lookbackDays:60,series:[{id:"mood",domain:"core",history:a},{id:"activity",domain:"health",history:b},...extra]});
const first=x=>observe(x).pairs[0];
test("rank correlation handles ties and constant inputs",()=>{assert.equal(rankCorrelation([1,1,2],[3,3,4]),1);assert.equal(rankCorrelation([1,1],[2,3]),null);});
test("positive and inverse daily changes",()=>{assert.equal(first(req()).direction,"positive");assert.equal(first(req(x,rows(i=>-x[i].value))).direction,"negative");});
test("shared constant trend does not establish association",()=>assert.equal(first(req(rows(i=>i),rows(i=>2*i))).reason,"constant-change-series"));
test("chronological reversal abstains",()=>assert.equal(first(req(x,rows(i=>i<30?x[i].value:-x[i].value))).status,"abstain"));
test("no interpolation across sparse collection days",()=>{const a=x.map((r,i)=>i%2?{...r,value:null}:r);assert.equal(first(req(a)).evidence.pairedChanges,0);assert.equal(first(req(a)).reason,"insufficient-aligned-support");});
test("one-sided historical coverage abstains",()=>assert.equal(first(req(x.slice(0,30))).status,"abstain"));
test("invalid dates, duplicates and future rejected",()=>{for(const a of [[...x,x[0]],[...x,{day:day(60),value:1}],[...x,{day:"2026-02-30",value:1}]])assert.equal(observe(req(a)).status,"invalid-input");});
test("rejects nonnumeric, nonfinite, excessive values, metadata and non-synthetic requests",()=>{
 for(const v of ["1",NaN,Infinity,1e10])assert.equal(observe(req([{day:day(0),value:v}])).status,"invalid-input");
 assert.equal(observe({...req(),synthetic:false}).status,"invalid-input");
 assert.equal(observe(req([{day:day(0),value:1,note:"x"}])).status,"invalid-input");
});
test("Sky and Radio are not eligible for inference",()=>{for(const domain of ["sky","radio"])assert.equal(observe(req(x,x,[{id:"other",domain,history:x}])).status,"invalid-input");});
test("multiple metrics evaluate cross-domain pairs only, independent of input order",()=>{
 const input=req(x,x,[{id:"energy",domain:"core",history:x}]);const a=observe(input);
 assert.equal(a.pairs.length,2);assert.deepEqual(a,observe({...input,series:[...input.series].reverse()}));
 assert.equal(observe({...input,series:input.series.filter(s=>s.domain==="core")}).status,"invalid-input");
});
test("input not mutated; result contains no raw rows",()=>{const a=req();const before=JSON.stringify(a);const r=observe(a);assert.equal(JSON.stringify(a),before);assert.ok(!JSON.stringify(r).includes("history"));assert.ok(!JSON.stringify(r).includes(day(0)));});
test("invalid limits or duplicated metric IDs rejected",()=>{const a=req();for(const n of [29,91,NaN])assert.equal(observe({...a,lookbackDays:n}).status,"invalid-input");assert.equal(observe({...a,series:[a.series[0],a.series[0]]}).status,"invalid-input");});
test("shared hidden driver can produce association but never causal attribution",()=>{
 const hidden=rows(i=>Math.sin(i/2)*20+i%3);
 const r=first(req(hidden,rows(i=>2*hidden[i].value+3)));
 assert.equal(r.status,"observed-association");
 assert.equal(r.direction,"positive");
 assert.deepEqual(Object.keys(r).sort(),["coefficients","direction","domains","evidence","metrics","status"]);
});
test("missing dates and explicit nulls produce equivalent evidence",()=>{
 const a=x.map((r,i)=>i%5===0?{...r,value:null}:r);
 assert.deepEqual(observe(req(a)),observe(req(a.filter(r=>r.value!==null))));
});
