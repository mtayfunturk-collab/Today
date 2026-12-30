import test from 'node:test';
import assert from 'node:assert/strict';
import {createObservationSession as session,scenarios,windows} from './observation-screen-v094.mjs';
import {readFileSync} from 'node:fs';
const start=()=>session();
test('initial and run-without-selection remain disabled; session state isolated',()=>{
 const s=start();assert.equal(s.view().status,'disabled');assert.equal(s.view().canRun,false);assert.deepEqual(s.dispatch('run').cards,[]);
 s.dispatch('baseline',true);assert.equal(start().view().baseline,false);
});
test('capabilities independently enabled; no results until explicit run',()=>{
 const s=start();assert.equal(s.dispatch('baseline',true).status,'pending');
 assert.deepEqual(s.view().cards,[]);assert.deepEqual(s.dispatch('run').cards.map(c=>c.title),['Kişisel referans']);
 assert.equal(s.view().association,false);s.dispatch('baseline',false);s.dispatch('association',true);
 assert.deepEqual(s.dispatch('run').cards.map(c=>c.title),['Dönemsel ilişki']);assert.equal(s.view().baseline,false);
});
test('revoking either capability clears every previous result; only current scope can rerun',()=>{
 for(const key of ['baseline','association']){
  const s=start();s.dispatch('baseline',true);s.dispatch('association',true);
  assert.equal(s.dispatch('run').cards.length,2);const v=s.dispatch(key,false);
  assert.equal(v.status,'pending');assert.deepEqual(v.cards,[]);
  assert.deepEqual(s.dispatch('run').cards.map(c=>c.title),[key==='baseline'?'Dönemsel ilişki':'Kişisel referans']);
 }
});
test('global stop resets both switches, scenario, period and cards; run cannot resurrect',()=>{
 const s=start();s.dispatch('scenario','outlier');s.dispatch('days',30);s.dispatch('baseline',true);s.dispatch('association',true);s.dispatch('run');
 assert.deepEqual(s.dispatch('revoke'),start().view());assert.deepEqual(s.dispatch('run'),start().view());
});
test('scenario and window changes clear stale cards until explicit run',()=>{
 const s=start();s.dispatch('baseline',true);s.dispatch('run');assert.deepEqual(s.dispatch('scenario','missing-current').cards,[]);
 const missing=s.dispatch('run').cards[0];assert.match(missing.detail,/Son gün/);assert.equal(missing.label,'Gözlem sunulamıyor');
 assert.deepEqual(s.dispatch('days',7).cards,[]);assert.match(s.dispatch('run').cards[0].detail,/30 günlük/);
});
test('period-only association wording and no causal or personal health claim',()=>{
 const s=start();s.dispatch('association',true);
 let c=s.dispatch('run').cards[0];assert.equal(c.label,'Betimleyici ilişki');assert.match(c.detail,/Ters yönlü/);assert.match(c.detail,/ortak etkenler incelenmedi/);
 s.dispatch('scenario','opposite');assert.match(s.dispatch('run').cards[0].detail,/Aynı yönlü/);
 s.dispatch('scenario','independent');assert.equal(s.dispatch('run').cards[0].label,'Gözlem sunulamıyor');
 s.dispatch('days',30);assert.match(s.dispatch('run').cards[0].detail,/90 günlük/);
});
test('all 72 scope-scenario-window combinations display only selected cards and stop clears',()=>{
 let n=0;
 for(const scenario of Object.keys(scenarios))for(const days of windows)for(const [baseline,association] of [[true,false],[false,true],[true,true]]){
  const s=start();s.dispatch('scenario',scenario);s.dispatch('days',days);s.dispatch('baseline',baseline);s.dispatch('association',association);
  const v=s.dispatch('run');assert.equal(v.status,'ready');assert.equal(v.cards.length,Number(baseline)+Number(association));assert.equal(v.syntheticOnly,true);
  for(const c of v.cards){assert.ok(c.label&&c.detail);assert.ok(!JSON.stringify(c).includes('undefined'));assert.ok(Object.isFrozen(c));}
  assert.deepEqual(s.dispatch('revoke').cards,[]);n++;
 }
 assert.equal(n,72);
});
test('closed controls reject incoming raw data and views cannot be mutated',()=>{
 const s=start();for(const [action,value] of [['events',[]],['baseline','true'],['scenario','constructor'],['scenario',{}],['days',180],['days','90']])assert.throws(()=>s.dispatch(action,value));
 assert.equal(s.view().status,'disabled');s.dispatch('baseline',true);const v=s.dispatch('run');
 assert.throws(()=>{v.cards[0].label='altered';});assert.throws(()=>v.cards.push({}));assert.notEqual(s.view().cards[0].label,'altered');
});
test('local HTML has restrictive CSP; page lifecycle clears cards; no storage/network API',()=>{
 const html=readFileSync(new URL('./observation-screen-v094.html',import.meta.url),'utf8');
 const dom=readFileSync(new URL('./observation-screen-dom-v094.mjs',import.meta.url),'utf8');
 assert.match(html,/connect-src 'none'/);assert.match(html,/id="run" disabled/);assert.match(html,/Yalnız örnek veriler/);
 assert.match(dom,/replaceChildren\(\)/);assert.match(dom,/pagehide/);assert.match(dom,/pageshow/);assert.match(dom,/dispatch\('revoke'\)/);
 assert.doesNotMatch(dom,/innerHTML|localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|navigator\./);
});
