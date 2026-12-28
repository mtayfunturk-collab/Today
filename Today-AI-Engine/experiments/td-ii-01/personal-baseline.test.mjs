import test from "node:test";
import assert from "node:assert/strict";
import { observePersonalBaseline as observe } from "./personal-baseline.mjs";
const day = n => new Date(Date.UTC(2026,0,n)).toISOString().slice(0,10);
const history = (center=10) => Array.from({length: 14}, (_,i) => ({day:day(i+1),value:center+[-1,0,1,0,2,-2,1][i%7]}));
const run = (value, rows=history(), extra={}) => observe({history:rows,current:{day:day(15),value},lookbackDays:14,...extra});
test("ordinary value within personal baseline",()=>assert.equal(run(11).direction,"within-baseline"));
test("same value can differ across personal baselines",()=>{
 assert.equal(run(20).direction,"above-baseline"); assert.equal(run(20,history(20)).direction,"within-baseline");
});
test("below baseline direction",()=>assert.equal(run(0).direction,"below-baseline"));
test("large historical outlier only moves median within central observations",()=>{
 const rows=history(); rows[0].value=100000; assert.ok(Math.abs(run(10,rows).center-run(10).center)<=0.5);
 assert.equal(run(10,rows).direction,"within-baseline");
});
test("no imputation; evidence excludes missing and counts missing dates",()=>{
 const rows=history();rows[0].value=null;rows.splice(1,2);
 const r=run(10,rows);assert.equal(r.evidence.observedDays,11);assert.equal(r.evidence.missingDays,3);assert.ok(!r.evidence.evidenceDays.includes(day(1)));
});
test("sparse baseline abstains",()=>assert.equal(run(10,history().slice(0,6)).reason,"insufficient-baseline"));
test("coverage threshold abstains even with seven measurements",()=>assert.equal(run(10,history().slice(0,7),{lookbackDays:90}).reason,"insufficient-baseline"));
test("missing current abstains",()=>assert.equal(run(null).reason,"missing-current"));
test("constant baseline abstains rather than fabricating spread",()=>assert.equal(run(12,history().map(x=>({...x,value:10}))).reason,"zero-baseline-dispersion"));
test("same/future day leakage rejected",()=>{
 assert.equal(run(10,[...history(),{day:day(15),value:10}]).reason,"nonhistorical-observation");
 assert.equal(run(10,[...history(),{day:day(16),value:10}]).reason,"nonhistorical-observation");
});
test("duplicates rejected",()=>assert.equal(run(10,[...history(),history()[0]]).reason,"duplicate-day"));
test("nonfinite and invalid dates rejected",()=>{
 assert.equal(run(10,[{day:day(1),value:Infinity}]).status,"invalid-input");
 assert.equal(run(10,[{day:"2026-02-30",value:1}]).status,"invalid-input");
});
test("does not mutate inputs; deterministic under reordered history",()=>{
 const rows=history();const before=JSON.stringify(rows);const a=run(10,rows);
 assert.equal(JSON.stringify(rows),before);assert.deepEqual(a,run(10,[...rows].reverse()));
 assert.ok(Object.isFrozen(a.evidence.evidenceDays));
});
test("older rows excluded from comparison",()=>{
 const r=run(10,[{day:"2025-12-15",value:500},...history()]);
 assert.equal(r.evidence.observedDays,14);assert.equal(r.center,10);
});
test("malformed request returns error without throwing",()=>{assert.equal(observe(null).status,"invalid-input");assert.equal(observe([]).status,"invalid-input");});
