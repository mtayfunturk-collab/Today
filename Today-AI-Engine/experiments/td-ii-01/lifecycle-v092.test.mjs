import test from 'node:test';
import assert from 'node:assert/strict';
import {observeLifecycle} from './lifecycle-v092.mjs';
import {lifecycleCase,runLifecycleBenchmark} from './lifecycle-benchmark-v092.mjs';
const result=runLifecycleBenchmark(),get=m=>result.summary.find(x=>x.mode===m);
const target=r=>r.pairs.find(x=>x.metrics.join('|')==='core0|health0');
test('stable and reversed directions classified without historical direction leaking into recent display',()=>{
 for(const mode of ['stable-positive','stable-negative','reversal'])assert.equal(get(mode).matched,64);
 const p=target(observeLifecycle(lifecycleCase('reversal',0)));assert.equal(p.past.direction,'positive');assert.equal(p.recentDisplay.direction,'negative');assert.equal(p.recentDisplay.scope,'recent-window-only');
});
test('emergence and non-redetection are period observations not causal or absence claims',()=>{
 assert.equal(get('emergence').matched,64);assert.equal(get('not-redetected').matched,64);
 const p=target(observeLifecycle(lifecycleCase('not-redetected',0)));assert.equal(p.past.role,'historical-period');assert.equal(p.recentDisplay,null);assert.match(p.limitation,/absence/);
});
test('missing and stale recent evidence cannot be displayed; previous and gap distinguish unavailable comparisons',()=>{
 for(const mode of ['recent-missing','recent-trailing','stale']){assert.equal(get(mode).matched,64);assert.equal(get(mode).displays,0);}
 for(const mode of ['previous-missing','previous-trailing','gap'])assert.equal(get(mode).matched,64);
});
test('invalid request, future, overlapping periods, unequal duration, identity mismatch are rejected',()=>{
 const x=lifecycleCase('stable-positive',0);
 for(const bad of [null,{}, {...x,evaluationDay:x.previous.asOf},{...x,recent:x.previous},{...x,recent:{...x.recent,lookbackDays:89}},{...x,recent:{...x.recent,series:x.recent.series.map((s,i)=>i?s:{...s,id:'changed'})}},{...x,previous:{...x.previous,synthetic:false}}])assert.equal(observeLifecycle(bad).status,'invalid-input');
});
test('evidence tier change retains observed misses rather than pretending certainty',()=>{
 assert.equal(get('weaker').matched,58);assert.equal(get('stronger').matched,57);
 assert.equal(get('no-link').displays,0);
 assert.equal(result.rows.length,896);
});
