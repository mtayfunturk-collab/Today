/** Isolated v0.9.2: period-addressed descriptive evidence, never a live/causal claim. */
import {extractEvidence,reportAt} from './calibration-v09.mjs';
const D=86400000;
function day(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;const t=Date.parse(s+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s?t/D:null;}
const iso=t=>new Date(t*D).toISOString().slice(0,10);
const signature=x=>x.series.map(s=>s.domain+':'+s.id).sort().join('|');
const tier=p=>p.status==='prior-confirmed'?2:p.status==='exploratory-daily'?1:0;
function coverage(input,metrics){
 const end=day(input.asOf),start=end-input.lookbackDays;
 const maps=metrics.map(id=>new Map(input.series.find(s=>s.id===id).history.filter(r=>r.value!==null).map(r=>[day(r.day),r.value])));
 const a=[[],[],[]],b=[[],[],[]],possible=[0,0,0],possible2=[0,0,0];let last=null;
 for(let t=start+1;t<end;t++){
  const j=Math.min(2,Math.floor((t-start)*3/(end-start)));possible[j]++;if(t>=start+2)possible2[j]++;
  if(!maps.every(m=>m.has(t)&&m.has(t-1)))continue;
  a[j].push(maps.map(m=>m.get(t)-m.get(t-1)));last=t;
  if(t>=start+2&&maps.every(m=>m.has(t-2)))b[j].push(maps.map(m=>m.get(t)-2*m.get(t-1)+m.get(t-2)));
 }
 const f=a.flat(),s=b.flat();
 const variable=rows=>rows.length>0&&[0,1].every(j=>new Set(rows.map(r=>r[j])).size>1);
 const enough=f.length>=36&&s.length>=36&&f.length/(end-start-1)>=.8&&s.length/(end-start-2)>=.8&&
  a.every((r,j)=>r.length>=12&&r.length/possible[j]>=.7&&variable(r))&&
  b.every((r,j)=>r.length>=12&&r.length/possible2[j]>=.7&&variable(r));
 return {adequate:enough,pairedChanges:f.length,pairedSecond:s.length,lastPairedDay:last===null?null:iso(last)};
}
function period(input,p){
 return {start:iso(day(input.asOf)-input.lookbackDays),end:iso(day(input.asOf)-1),tier:p.status,direction:p.direction,coverage:coverage(input,p.metrics)};
}
/** No persistent store; two disjoint equal-length windows. evaluationDay explicit. */
export function observeLifecycle(request){
 if(!request||typeof request!=='object'||Array.isArray(request))return {status:'invalid-input'};
 const {previous,recent,evaluationDay}=request;
 if(!previous||!recent||day(evaluationDay)===null)return {status:'invalid-input'};
 const a=reportAt(extractEvidence(previous),.30),b=reportAt(extractEvidence(recent),.30);
 if(a.status!=='evaluated'||b.status!=='evaluated'||previous.lookbackDays!==recent.lookbackDays||signature(previous)!==signature(recent))return {status:'invalid-input'};
 const cut=day(previous.asOf),next=day(recent.asOf)-recent.lookbackDays,evaluation=day(evaluationDay),recentEnd=day(recent.asOf);
 if(next<cut||evaluation<recentEnd)return {status:'invalid-input'};
 return {status:'evaluated',evaluationDay,pairs:a.pairs.map(p=>{
  const q=b.pairs.find(x=>x.metrics.join('|')===p.metrics.join('|'));
  const past=period(previous,p),latest=period(recent,q);
  const stale=evaluation-recentEnd>7||latest.coverage.lastPairedDay!==null&&evaluation-day(latest.coverage.lastPairedDay)>7;
  const aTier=tier(p),bTier=tier(q);
  // Evidence may be described only as belonging to its exact observed period.
  const usable=!stale&&latest.coverage.adequate;
  let transition;
  if(stale)transition='stale-recent-period';
  else if(!latest.coverage.adequate)transition='insufficient-recent-evidence';
  else if(next!==cut)transition='comparison-gap';
  else if(!past.coverage.adequate||past.coverage.lastPairedDay===null||cut-day(past.coverage.lastPairedDay)>7)transition='insufficient-previous-evidence';
  else if(!aTier&&!bTier)transition='not-detected-in-either';
  else if(!aTier)transition='newly-detected';
  else if(!bTier)transition='not-redetected';
  else if(p.direction!==q.direction)transition='direction-changed';
  else if(aTier>bTier)transition='weaker-evidence-tier';
  else if(aTier<bTier)transition='stronger-evidence-tier';
  else transition='same-direction-same-tier';
  return {metrics:p.metrics,past:{...past,role:'historical-period'},recent:{...latest,role:'recent-period'},
   transition,recentDisplay:usable&&bTier?{direction:q.direction,tier:q.status,periodStart:latest.start,periodEnd:latest.end,scope:'recent-window-only'}:null,
   limitation:'no causal, current-day, persistence or absence claim'};
 })};
}
