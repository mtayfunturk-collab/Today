/** Synthetic-only comparison of actual production recurrence and experimental negative daily-change association.
 * Not interchangeable output semantics; no production imports of this experiment.
 */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildTodayContext} from '../../src/context-builder.mjs';
import {observeMultiWindow} from '../../src/multi-window-observer.mjs';
import {observeGuardedMultiscale} from './guarded-multiscale.mjs';
const template=JSON.parse(readFileSync(new URL('../../fixtures/synthetic/nut-017.1-context-request.json',import.meta.url),'utf8'));
const DAYS=90, N=24;
const date=i=>new Date(Date.UTC(2039,9,18+i)).toISOString().slice(0,10);
const families=['linked-short','linked-above-fixed','independent-short','constant-short','opposite','sparse-linked','missing-block-linked'];
function rng(seed){let a=seed>>>0;return ()=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return a/4294967296;};}
function make(f,k){
 const random=rng(712321+k*7919+families.indexOf(f)*104729);
 const rows=[];
 for(let i=0;i<DAYS;i++){
  const c=random()<.5, other=random()<.5, noise=Math.round(random()*16)-8;
  let minutes;
  switch(f){
   case 'linked-short':case 'sparse-linked':case 'missing-block-linked': minutes=(c?310:470)+noise;break;
   case 'linked-above-fixed':minutes=(c?420:560)+noise;break;
   case 'independent-short':minutes=(other?310:470)+noise;break;
   case 'constant-short':minutes=320;break;
   case 'opposite':minutes=(c?470:310)+noise;break;
   default:throw Error('family');
  }
  const missing=(f==='sparse-linked'&&i%4!==0)||(f==='missing-block-linked'&&i>=30&&i<60);
  rows.push({day:date(i),choice:missing?null:c?'C':'A',minutes:missing?null:minutes});
 }
 return rows;
}
function run(rows,edit=()=>{}){
 const request=structuredClone(template);
 request.consent.grantedAt='2039-01-01T00:00:00Z';
 request.window={startDate:date(0),endDate:date(DAYS-1),maxEventsPerSource:366};
 request.events=rows.flatMap((r,i)=>{
  const evt=(source,eventType,payload)=>({schemaVersion:1,eventId:'synthetic-'+source+'-'+i,source,eventType,createdAt:r.day+'T12:00:00Z',localDate:r.day,payload});
  return [...(r.choice===null?[]:[evt('today-core','daily-checkin',{choice:r.choice})]),...(r.minutes===null?[]:[evt('today-health','sleep-record',{durationMinutes:r.minutes})])];
 });
 edit(request);
 const built=buildTodayContext(request);
 if(!built.ok)return {rejected:built.error.code};
 const old=observeMultiWindow({context:built.context,requestedAt:request.requestedAt});
 assert.equal(old.ok,true,JSON.stringify(old.error));
 const byMetric=id=>old.report.observations.find(x=>x.metric===id)?.values??[];
 const core=byMetric('core'),sleep=byMetric('sleep');
 const recurrence=old.report.observations.find(x=>x.metric==='core-short-sleep');
 // Both methods use precisely the same consented, selected daily records.
 // C indicator is a test encoding, not an ordered scale or diagnosis.
 const candidate=observeGuardedMultiscale({synthetic:true,asOf:date(DAYS),lookbackDays:DAYS,series:[
  {id:'core-c',domain:'core',history:core.map(r=>({day:r.localDate,value:Number(r.value==='C')}))},
  {id:'sleep-minutes',domain:'health',history:sleep.map(r=>({day:r.localDate,value:r.value}))}
 ]});
 assert.equal(candidate.status,'evaluated');
 const p=candidate.pairs[0];
 const rawPairs=rows.filter(r=>r.choice!==null&&r.minutes!==null);
 if(!edit.changed){
   assert.equal(core.length,rows.filter(r=>r.choice!==null).length);
   assert.equal(sleep.length,rows.filter(r=>r.minutes!==null).length);
   const count=rawPairs.filter(r=>r.choice==='C'&&r.minutes<360).length;
   assert.equal(Boolean(recurrence),count>=2);
   if(recurrence)assert.equal(recurrence.matchingDays,count);
 }
 return {oldRecurrence:!!recurrence,oldMatchedDays:recurrence?.matchingDays??0,oldCoreDays:core.length,oldSleepDays:sleep.length,candidateStatus:p.status,candidateDirection:p.direction??null,candidateReason:p.reason??null,candidateNegative:p.status==='observed-association'&&p.direction==='negative'};
}
export function evaluate(){
 const results=[];
 for(const family of families)for(let k=0;k<N;k++){
  // Label determined by generator before either implementation is executed.
  const expected=family==='linked-short'||family==='linked-above-fixed'?'negative':family==='sparse-linked'||family==='missing-block-linked'?'insufficient':family==='opposite'?'positive':'no-negative';
  results.push({family,replicate:k,expected,...run(make(family,k))});
 }
 const summary=families.map(family=>{
  const set=results.filter(r=>r.family===family);
  return {family,expected:set[0].expected,n:set.length,productionRecurrence:set.filter(r=>r.oldRecurrence).length,candidateNegative:set.filter(r=>r.candidateNegative).length,candidatePositive:set.filter(r=>r.candidateDirection==='positive').length,candidateAbstain:set.filter(r=>r.candidateStatus==='abstain').length};
 });
 return {summary,results};
}
export function checkBoundary(){
 const rows=make('linked-short',0);
 const deny=r=>{r.consent.permissions.health.allowed=false;r.consent.permissions.health.dataClasses=[];};
 deny.changed=true;
 const result=run(rows,deny);
 assert.equal(result.oldSleepDays,0);assert.equal(result.oldRecurrence,false);assert.equal(result.candidateNegative,false);
 const reject=r=>{r.consent.granted=false;};reject.changed=true;
 assert.ok(run(rows,reject).rejected);
 return {healthDenied:result,consentDenied:run(rows,reject)};
}
