import {observeLifecycle} from './lifecycle-v092.mjs';
const date=i=>new Date(Date.UTC(2045,0,1+i)).toISOString().slice(0,10);
const modes=['stable-positive','stable-negative','reversal','emergence','not-redetected','weaker','stronger','no-link','recent-missing','recent-trailing','previous-missing','stale','gap','previous-trailing'];
function rng(seed){let x=seed>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return (x+.5)/4294967296;};}
function norm(r){return Math.sqrt(-2*Math.log(r()))*Math.cos(2*Math.PI*r());}
const strengths={'stable-positive':[.95,.95],'stable-negative':[-.95,-.95],reversal:[.95,-.95],emergence:[0,.95],'not-redetected':[.95,0],weaker:[.95,.62],stronger:[.62,.95],'no-link':[0,0],'recent-missing':[.95,.95],'recent-trailing':[.95,.95],'previous-missing':[.95,.95],stale:[.95,.95],gap:[.95,.95],'previous-trailing':[.95,.95]};
const expected={'stable-positive':'same-direction-same-tier','stable-negative':'same-direction-same-tier',reversal:'direction-changed',emergence:'newly-detected','not-redetected':'not-redetected',weaker:'weaker-evidence-tier',stronger:'stronger-evidence-tier','no-link':'not-detected-in-either','recent-missing':'insufficient-recent-evidence','recent-trailing':'stale-recent-period','previous-missing':'insufficient-previous-evidence',stale:'stale-recent-period',gap:'comparison-gap','previous-trailing':'insufficient-previous-evidence'};
export function lifecycleCase(mode,k){
 const make=period=>{
  const rho=strengths[mode][period],r=rng(5200971+modes.indexOf(mode)*791893+k*104729+period*17890791),h=Array.from({length:6},()=>[]),level=Array(6).fill(0);
  const start=period*90+(mode==='gap'&&period?15:0);
  for(let i=0;i<90;i++){
   const u=Array.from({length:6},()=>norm(r));u[3]=rho*u[0]+Math.sqrt(1-rho*rho)*u[3];
   for(let j=0;j<6;j++){
    level[j]+=u[j];
    const missing=j===3&&((mode==='recent-missing'&&period===1||mode==='previous-missing'&&period===0)&&i>=30&&i<60||(mode==='recent-trailing'&&period===1||mode==='previous-trailing'&&period===0)&&i>=80);
    h[j].push({day:date(start+i),value:missing?null:level[j]});
   }
  }
  return {synthetic:true,lookbackDays:90,asOf:date(start+90),series:h.map((history,j)=>({id:j<3?'core'+j:'health'+(j-3),domain:j<3?'core':'health',history}))};
 };
 return {previous:make(0),recent:make(1),evaluationDay:date(180+(mode==='stale'?14:mode==='gap'?15:0))};
}
export function runLifecycleBenchmark(){
 const rows=modes.flatMap(mode=>Array.from({length:64},(_,k)=>{
  const r=observeLifecycle(lifecycleCase(mode,k));if(r.status!=='evaluated')throw Error('invalid case');
  const target=r.pairs.find(p=>p.metrics.join('|')==='core0|health0');
  const other=r.pairs.filter(p=>p!==target);
  return {mode,k,expected:expected[mode],actual:target.transition,pastTier:target.past.tier,recentTier:target.recent.tier,pastDirection:target.past.direction,recentDirection:target.recentDisplay?.direction??null,display:!!target.recentDisplay,otherDisplays:other.filter(x=>x.recentDisplay).length};
 }));
 const summary=modes.map(mode=>{const rs=rows.filter(r=>r.mode===mode);return {mode,n:rs.length,expected:expected[mode],matched:rs.filter(r=>r.actual===r.expected).length,displays:rs.filter(r=>r.display).length,otherDisplays:rs.reduce((n,r)=>n+r.otherDisplays,0),actual:Object.fromEntries([...new Set(rs.map(r=>r.actual))].sort().map(a=>[a,rs.filter(r=>r.actual===a).length]))};});
 return {summary,rows};
}
