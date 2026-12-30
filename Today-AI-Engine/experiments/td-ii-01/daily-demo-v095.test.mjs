import test from 'node:test';
import assert from 'node:assert/strict';
import {createDailyDemo as create,explainObservation} from './daily-demo-v095.mjs';
import {createObservationSession} from './observation-screen-v094.mjs';
import {readFileSync} from 'node:fs';
test('new fictional session is blank and immutable',()=>{
 const s=create(),v=s.view();assert.deepEqual(v,{syntheticOnly:true,day:1,count:0,recorded:false,canAdvance:true,status:'empty'});
 assert.throws(()=>{v.count=2});assert.equal(create().view().count,0);
});
test('record / repeated record / undo are idempotent',()=>{
 const s=create();assert.equal(s.dispatch('record').count,1);assert.equal(s.dispatch('record').count,1);
 assert.equal(s.dispatch('undo').count,0);assert.equal(s.dispatch('undo').count,0);
});
test('skipping is allowed with non-punitive return; no phantom first record',()=>{
 const s=create();assert.equal(s.dispatch('next').status,'optional-return');assert.equal(s.view().count,0);
 assert.equal(s.dispatch('record').count,1);assert.equal(s.dispatch('undo').status,'optional-return');
});
test('two fictional records maximum; day 2 cannot advance or duplicate',()=>{
 const s=create();s.dispatch('record');s.dispatch('next');assert.equal(s.view().recorded,false);
 assert.equal(s.dispatch('record').count,2);assert.equal(s.dispatch('next').day,2);assert.equal(s.dispatch('record').count,2);
});
test('reset clears both fictional days with no shared state',()=>{
 const s=create();s.dispatch('record');s.dispatch('next');s.dispatch('record');
 assert.deepEqual(s.dispatch('reset'),create().view());assert.throws(()=>s.dispatch({events:[]}));
});
test('the daily loop cannot activate observations or supply data',()=>{
 const s=create(),o=createObservationSession();s.dispatch('record');s.dispatch('next');s.dispatch('record');
 assert.equal(o.dispatch('run').status,'disabled');assert.deepEqual(o.view().cards,[]);
});
test('comprehension exercise distinguishes association from causation',()=>{
 assert.equal(explainObservation('together').correct,true);assert.equal(explainObservation('cause').correct,false);
 assert.match(explainObservation('cause').text,/neden-sonuç kanıtı değildir/);assert.throws(()=>explainObservation('real user input'));
});
test('HTML and DOM identify independent fixture sources and reset both controllers',()=>{
 const html=readFileSync(new URL('./observation-screen-v094.html',import.meta.url),'utf8');
 const dom=readFileSync(new URL('./observation-screen-dom-v094.mjs',import.meta.url),'utf8');
 assert.match(html,/ayrı, önceden oluşturulmuş örnek geçmişi/);assert.match(html,/id="quiz" hidden/);
 assert.match(dom,/daily.dispatch\('reset'\)/);assert.match(dom,/session.dispatch\('revoke'\)/);
 assert.match(dom,/quiz-feedback'\).textContent=''/);assert.doesNotMatch(dom,/localStorage|sessionStorage|fetch\(/);
});
