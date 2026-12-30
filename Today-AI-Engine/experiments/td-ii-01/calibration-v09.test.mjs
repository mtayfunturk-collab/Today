import test from 'node:test';
import assert from 'node:assert/strict';
import {GRID,wilsonUpper,selectThreshold,extractEvidence,reportAt} from './calibration-v09.mjs';
import {makeCases,runCalibration} from './calibration-benchmark-v09.mjs';
const report=runCalibration(),cal=makeCases('calibration'),hold=makeCases('holdout');
test('calibration and holdout have disjoint seeds and null-only fit',()=>{
 assert.equal(cal.length,384);assert.equal(hold.length,960);
 assert.equal(new Set([...cal,...hold].map(x=>x.seed)).size,1344);
 assert.ok(cal.every(x=>x.expected===null));
 assert.throws(()=>selectThreshold(hold.slice(0,384).map(x=>({...x,evidence:extractEvidence(x.input)}))));
});
test('Wilson interval is conservative for zero and checks input',()=>{
 assert.ok(wilsonUpper(0,128)>.02&&wilsonUpper(0,128)<.04);
 assert.ok(wilsonUpper(1,128)>wilsonUpper(0,128));
 assert.throws(()=>wilsonUpper(2,1));
});
test('threshold selected on calibration only, independent null holdout satisfies per-family cap',()=>{
 assert.equal(report.calibration.qualified,true);
 assert.ok(GRID.includes(report.calibration.threshold));
 assert.ok(report.holdout.filter(r=>r.mode.endsWith('-null')).every(r=>r.qualified));
 assert.ok(report.calibration.grid.filter(c=>c.threshold<report.calibration.threshold).every(c=>c.byMode.some(x=>x.upper95>.05)));
});
test('exploratory tier adds detection without promoting or erasing prior confirmed results',()=>{
 const moderate=report.holdout.filter(r=>r.mode.startsWith('moderate'));
 assert.ok(moderate.reduce((s,r)=>s+r.extraTarget,0)>64);
 for(const c of hold.filter(x=>x.mode==='strong-positive').slice(0,8)){
  const e=extractEvidence(c.input),r=reportAt(e,report.calibration.threshold);
  assert.equal(r.pairs.filter(p=>p.status==='prior-confirmed').length,e.pairs.filter(p=>p.priorStatus==='observed-association').length);
  assert.ok(r.pairs.filter(p=>p.status==='exploratory-daily').every(p=>p.priorStatus!=='observed-association'));
  assert.ok(reportAt(e,1.01).pairs.every(p=>p.status!=='exploratory-daily'));
 }
});
test('missing blocks, direction changes, hidden driver limitation and invalid synthetic inputs',()=>{
 for(const mode of ['sign-change','missing-block'])assert.equal(report.holdout.find(r=>r.mode===mode).reportFamilies,0);
 assert.equal(report.holdout.find(r=>r.mode==='hidden-driver').targetPrior,64);
 assert.equal(extractEvidence({...hold[0].input,synthetic:false}).status,'invalid-input');
 assert.equal(reportAt(extractEvidence(hold[0].input),.123).status,'invalid-threshold');
});
