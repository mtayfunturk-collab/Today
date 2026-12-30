import test from "node:test";
import assert from "node:assert/strict";
import {observeChangeAware as observe} from "./change-aware-baseline.mjs";
import {observePersonalBaseline as original} from "./personal-baseline.mjs";
const day=i=>new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10);
const pattern=[-1,0,1,-2,2,0,1,-1,0,1];
const rows=(shift=0)=>Array.from({length:30},(_,i)=>({day:day(i),value:10+pattern[i%10]+(i>=20?shift:0)}));
const request=(history,current=10)=>({history,current:{day:day(30),value:current},lookbackDays:30});
test("no clear shift retains original result and window",()=>{
 const i=request(rows());const r=observe(i);assert.equal(r.direction,original(i).direction);
 assert.equal(r.referenceWindowDays,30);assert.equal(r.change.status,"no-clear-shift");
});
test("persistent upward shift selects recent reference",()=>{
 const r=observe(request(rows(6),8));assert.equal(r.referenceWindowDays,10);
 assert.equal(r.change.status,"observed-shift");assert.equal(r.direction,"below-baseline");
});
test("persistent downward shift selects recent reference",()=>{
 const r=observe(request(rows(-6),12));assert.equal(r.referenceWindowDays,10);assert.equal(r.direction,"above-baseline");
});
test("missing recent window falls back explicitly",()=>{
 const history=rows(6).map((r,i)=>i>=20?{...r,value:null}:r);
 const r=observe(request(history));assert.equal(r.referenceWindowDays,30);
 assert.equal(r.change.reason,"insufficient-window-support");
});
test("single outlier not change evidence",()=>{
 const history=rows();history[29].value=1e5;
 assert.equal(observe(request(history)).change.status,"no-clear-shift");
});
test("degenerate recent window retains long descriptive reference",()=>{
 const history=rows().map((r,i)=>i>=20?{...r,value:16}:r);
 const r=observe(request(history));assert.equal(r.change.reason,"zero-window-dispersion");
 assert.equal(r.referenceWindowDays,30);
});
test("invalid, abstention and missing current preserve existing guard",()=>{
 const malformed=request([...rows(),rows()[0]]);assert.deepEqual(observe(malformed),original(malformed));
 const missing=request(rows(),null);assert.deepEqual(observe(missing),original(missing));
});
test("window selection does not depend on current value",()=>{
 const a=observe(request(rows(6),8)),b=observe(request(rows(6),22));
 assert.deepEqual(a.change,b.change);assert.equal(a.referenceWindowDays,b.referenceWindowDays);
});
test("earlier and recent evidence are disjoint, immutable, ordered",()=>{
 const i=request(rows(6),8),r=observe(i);
 assert.equal(r.change.recentEvidenceDays.length,10);
 assert.equal(r.change.earlierEvidenceDays.length,20);
 assert.equal(new Set([...r.change.recentEvidenceDays,...r.change.earlierEvidenceDays]).size,30);
 assert.ok(Object.isFrozen(r.change.recentEvidenceDays));
 assert.deepEqual(r,observe({...i,history:[...i.history].reverse()}));
});
