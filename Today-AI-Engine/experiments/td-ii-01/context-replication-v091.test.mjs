import test from 'node:test';
import assert from 'node:assert/strict';
import {contextSensitivity,replicateDiscovery} from './context-replication-v091.mjs';
import {contextCase,periodCase,runV091} from './context-replication-benchmark-v091.mjs';
const r=runV091();
test('fresh measured linear, nonlinear and lagged context is flagged as context-dominated, not causal',()=>{
 for(const mode of ['linear','shifted-square','lagged']){const x=r.context.find(v=>v.mode===mode);assert.equal(x.dominated,64);assert.equal(x.retained,0);}
});
test('retained relationships and unavailable context are distinguished',()=>{
 assert.equal(r.context.find(v=>v.mode==='retained').retained,64);
 assert.equal(r.context.find(v=>v.mode==='hidden').unmeasured,64);
 assert.equal(r.context.find(v=>v.mode==='missing').inconclusive,64);
 const c=contextCase('linear',0,1);assert.equal(contextSensitivity(c.input,{...c.context,history:[...c.context.history,c.context.history[0]]}).status,'invalid-input');
 assert.equal(contextSensitivity({...c.input,synthetic:false},c.context).status,'invalid-input');
});
test('repeat period rejects overlap and does not promote prior exploratory to confirmed',()=>{
 const a=periodCase('moderate',0,0),b=periodCase('moderate',0,1);
 assert.equal(replicateDiscovery(a,a).status,'invalid-input');
 const q=replicateDiscovery(a,b);assert.equal(q.status,'evaluated');
 assert.ok(q.pairs.filter(x=>x.replication==='replicated-exploratory').every(x=>x.originalTier==='exploratory-daily'));
 assert.equal(replicateDiscovery(a,{...b,series:b.series.map((s,j)=>j? s:{...s,id:'changed'})}).status,'invalid-input');
});
test('new second-period check removes null and reversal discoveries, retains many moderate candidates',()=>{
 const get=m=>r.replication.find(x=>x.mode===m);
 assert.equal(get('null').otherExplore,1);assert.equal(get('null').otherReplicate,0);
 assert.equal(get('persistent-null').otherReplicate,0);
 assert.equal(get('reversal').replicateTarget,0);assert.equal(get('reversal').priorTarget,43);
 assert.equal(get('moderate').replicateTarget,78);assert.equal(get('weak').replicateTarget,4);
 assert.equal(get('strong').priorTarget,96);
});
