import test from "node:test";
import assert from "node:assert/strict";
import {observeTrendAware as trend} from "./trend-aware-baseline.mjs";
import {observeChangeAware as prior} from "./change-aware-baseline.mjs";
const day=i=>new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10);
const noise=[-1,1,0,2,-2,1,-1,0,1,0];
const rows=fn=>Array.from({length:30},(_,i)=>({day:day(i),value:10+noise[i%10]+fn(i)}));
const req=(history,value=10)=>({history,current:{day:day(30),value},lookbackDays:30});
test("stable history does not become trend",()=>{
 const i=req(rows(()=>0));const r=trend(i);assert.equal(r.direction,prior(i).direction);assert.equal(r.referenceWindowDays,30);
});
test("clear gradual trend uses last observed date, no extrapolation",()=>{
 const r=trend(req(rows(i=>i>=20?(i-19)*1.3:0),23));
 assert.equal(r.trend.status,"observed-trend");assert.equal(r.trend.anchorDay,day(29));assert.equal(r.referenceWindowDays,10);
 assert.equal(r.direction,"within-baseline");
});
test("short abrupt change with insufficient persistence abstains",()=>{
 const r=trend(req(rows(i=>i>=26?9:0),19));
 assert.equal(r.status,"abstain");assert.equal(r.reason,"provisional-late-change");
});
test("sparse recent major change abstains rather than fabricating reference",()=>{
 const h=rows(i=>i>=20?12:0).map((r,i)=>i>=20&&![22,27,29].includes(i)?{...r,value:null}:r);
 const r=trend(req(h,22));assert.equal(r.status,"abstain");assert.equal(r.reason,"sparse-change-evidence");
});
test("strong durable shift preserves v0.2 selected reference",()=>{
 const i=req(rows(i=>i>=20?8:0),18);assert.equal(prior(i).referenceWindowDays,10);
 const r=trend(i);assert.equal(r.referenceWindowDays,10);assert.equal(r.trend.status,"not-assessed");
});
test("single outlier does not trigger a new trend or abstention",()=>{
 const h=rows(()=>0);h[29].value=1e5;const r=trend(req(h));assert.equal(r.status,"observed");assert.equal(r.referenceWindowDays,30);
});
test("prior invalid and missing-current guards remain unchanged",()=>{
 for(const i of [req([...rows(()=>0),{day:day(31),value:1}]),req(rows(()=>0),null)])
  assert.deepEqual(trend(i),prior(i));
});
test("trend decision and fitted reference independent of current value",()=>{
 const h=rows(i=>i>=20?(i-19)*1.3:0);const a=trend(req(h,23)),b=trend(req(h,33));
 assert.deepEqual(a.trend,b.trend);assert.equal(a.center,b.center);
});
