import test from 'node:test';
import assert from 'node:assert/strict';
import {runSyntheticIntegrationPreview as preview} from './integration-preview-v093.mjs';
import {runIntegrationBenchmark} from './integration-benchmark-v093.mjs';
const r=runIntegrationBenchmark();
test('closed fixture controls and default disabled, no arbitrary event/context or real input',()=>{
 assert.equal(preview().status,'disabled');
 for(const x of [null,[],{events:[]},{context:{}},{baseline:'true'},{scenario:'real'},{days:180},{replicate:64}])assert.equal(preview(x).status,'rejected');
});
test('all 128 policy combinations enforce capability, consent and window scopes',()=>{
 assert.equal(r.policy.n,128);assert.equal(r.policy.pass,128);
 assert.equal(r.policy.disabled,32);assert.equal(r.policy.rejected,52);
});
test('scope denial cannot produce unauthorized observation; enabled categories separate',()=>{
 const base=preview({baseline:true});assert.ok(base.baseline);assert.equal(Object.hasOwn(base,'association'),false);
 const pair=preview({association:true});assert.ok(pair.association);assert.equal(Object.hasOwn(pair,'baseline'),false);
 const denied=preview({baseline:true,association:true,consentMode:'deny-health'});assert.equal(denied.baseline.status,'abstain');assert.equal(denied.association.status,'abstain');
 const core=preview({baseline:true,association:true,consentMode:'deny-core'});assert.ok(core.baseline);assert.equal(core.association.status,'abstain');
});
test('current missingness not replaced with yesterday, both association directions remain period-only',()=>{
 const x=preview({baseline:true,association:true,scenario:'missing-current'});assert.equal(x.baseline.reason,'missing-current');assert.equal(x.association.sleepDays,89);assert.match(x.association.scope,/period-only/);
 assert.equal(preview({association:true,scenario:'linked'}).association.direction,'negative');
 assert.equal(preview({association:true,scenario:'opposite'}).association.direction,'positive');
 assert.equal(preview({association:true,scenario:'sparse'}).association.status,'abstain');
});
test('outlier is descriptive and duplicate does not create extra day',()=>{
 const x=preview({baseline:true,scenario:'outlier'});assert.equal(x.baseline.direction,'above-baseline');
 const d=preview({baseline:true,association:true,scenario:'duplicate'});assert.equal(d.association.sleepDays,90);
});
test('minimal output with no note, raw payload, event identifiers or automatic actions',()=>{
 const x=preview({baseline:true,association:true,scenario:'excluded-note'}),s=JSON.stringify(x);
 for(const bad of ['SYNTHETIC_NOTE_MUST_NOT_LEAK','payload','eventId','consentId','durationMinutes'])assert.ok(!s.includes(bad));
 assert.equal(Object.isFrozen(x),true);assert.equal(Object.isFrozen(x.association),true);assert.equal(x.boundaries.productionEnabled,false);
 for(const k of ['persistent','externalTransfer','diagnosis','causalityClaim','actionExecuted','notificationSent','skyUsed'])assert.equal(x.boundaries[k],false);
 assert.deepEqual(x,preview({baseline:true,association:true,scenario:'excluded-note'}));
});
