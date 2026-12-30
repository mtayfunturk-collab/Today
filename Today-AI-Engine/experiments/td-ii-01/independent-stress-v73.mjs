/** v0.7.3: new fixed synthetic generators, different dates and PRNG from prior suites.
 * Not independent human cohorts, not a clinical/statistical calibration.
 */
import {observeGuardedMultiscale} from "./guarded-multiscale.mjs";
import {observeHardenedAssociation} from "./hardened-association.mjs";
import {observeGuardedContext} from "./guarded-context.mjs";
import {reviewFeedbackPreference} from "./reviewed-feedback.mjs";
const seeds=Array.from({length:24},(_,i)=>0x9e3779b9+7919*i);
const day=i=>new Date(Date.UTC(2027,0,11+i)).toISOString().slice(0,10);
function rng(seed){let s=seed>>>0;return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)/4294967296;};}
function normal(r){return Math.sqrt(-2*Math.log(Math.max(r(),1e-12)))*Math.cos(2*Math.PI*r());}
const pairModes=["null-white","null-persistent","strong-positive","strong-negative","moderate-link","slow-link","block-missing","hidden-driver"];
export function newPairCases(){
 return pairModes.flatMap(mode=>seeds.map((seed,k)=>{
  const r=rng(seed),h=Array.from({length:6},()=>[]),level=Array(6).fill(0),d=Array(6).fill(0);
  for(let i=0;i<90;i++){
   const u=Array.from({length:6},()=>normal(r));
   for(let j=0;j<6;j++)d[j]=(mode==="null-persistent"?(k%2?.96:.78)*d[j]:0)+u[j];
   if(mode==="strong-positive")d[3]=d[0]+.35*u[3];
   if(mode==="strong-negative")d[3]=-d[0]+.35*u[3];
   if(mode==="moderate-link")d[3]=.75*d[0]+.65*u[3];
   if(mode==="slow-link"){const pattern=3*Math.sin(i/(6+k%5)+k*.3);d[0]=pattern+.5*u[0];d[3]=pattern+.5*u[3];}
   if(mode==="block-missing")d[3]=d[0]+.3*u[3];
   if(mode==="hidden-driver"){const z=normal(r);d[0]=2*z+.3*u[0];d[3]=2*z+.3*u[3];}
   for(let j=0;j<6;j++){level[j]+=d[j];const missing=mode==="block-missing"&&j===3&&(i>=22&&i<=36||i>=63&&i<=70);
    h[j].push({day:day(i),value:missing?null:level[j]});}
  }
  const expected=mode==="strong-positive"?"core0|health0|positive":mode==="strong-negative"?"core0|health0|negative":null;
  return {id:"pair-"+mode+"-"+seed,mode,expected,scored:mode.startsWith("null")||mode.startsWith("strong"),input:{synthetic:true,asOf:day(90),lookbackDays:90,series:h.map((history,j)=>({id:j<3?"core"+j:"health"+(j-3),domain:j<3?"core":"health",history}))}};
 }));
}
const contextModes=["linear-driver","quadratic-driver","shifted-quadratic-driver","hidden-driver","retained","missing-context"];
export function newContextCases(){
 return contextModes.flatMap(mode=>seeds.map((seed,k)=>{
  const r=rng(seed),a=[],b=[],c=[];let x=0,y=0,z=0;
  for(let i=0;i<84;i++){
   const u=normal(r),v=normal(r),w=normal(r),hidden=normal(r);
   let dx,dy;
   if(mode==="linear-driver"){dx=2*w+.6*u;dy=2*w+.6*v;}
   else if(mode==="quadratic-driver"){dx=w*w+.25*u;dy=w*w+.25*v;}
   else if(mode==="shifted-quadratic-driver"){dx=(w+1.25)**2+.3*u;dy=(w+1.25)**2+.3*v;}
   else if(mode==="hidden-driver"){dx=2*hidden+.3*u;dy=2*hidden+.3*v;}
   else {dx=u+.3*w;dy=u+.3*w+.2*v;}
   x+=dx;y+=dy;z+=w;
   a.push({day:day(i),value:x});b.push({day:day(i),value:y});c.push({day:day(i),value:mode==="missing-context"&&(i+3*k)%5<2?null:z});
  }
  return {id:"context-"+mode+"-"+seed,mode,input:{synthetic:true,asOf:day(84),lookbackDays:84,series:[{id:"a",domain:"core",history:a},{id:"b",domain:"health",history:b}],context:{id:"z",kind:"synthetic-numeric-context",history:c}}};
 }));
}
const feedbackModes=["stable","changed","coherent-bad","sparse"];
export function newFeedbackCases(){
 return feedbackModes.flatMap(mode=>seeds.map((seed,k)=>{
  const r=rng(seed),target=k%2?4:4.5,metric="core_metric"; // fixed synthetic ID
  const feedback=[];
  for(let i=0;i<42;i++){
   const score=[3.6,3.85,4.15,4.35,4.7,5.3][i%6]+(r()-.5)*.04;
   const t=mode==="changed"&&i>=26?3.5:target;
   if(mode==="sparse"&&i>4)continue;
   feedback.push({day:day(i<26?i+4:i+15),metric,score,rating:score>t?"useful":"not-useful"});
  }
  const later=Array.from({length:12},(_,i)=>{const score=[3.6,3.85,4.15,4.35,4.7,5.3][i%6]+(r()-.5)*.04;return {score,useful:score>(mode==="coherent-bad"||mode==="changed"?3.5:target)};});
  return {id:"feedback-"+mode+"-"+seed,mode,request:{synthetic:true,asOf:day(60),domain:"core",metric,mode:"adaptive",feedback},later};
 }));
}
export function runIndependentStress(){
 const pairRows=newPairCases().map(c=>{
  const base=observeHardenedAssociation(c.input),r=observeGuardedMultiscale(c.input);
  const labels=x=>x.pairs.filter(p=>p.status==="observed-association").map(p=>p.metrics.join("|")+"|"+p.direction);
  return {id:c.id,mode:c.mode,expected:c.expected,scored:c.scored,prior:labels(base),confirmed:labels(r),exploratory:r.pairs.filter(p=>p.scale?.status==="exploratory-slow-pattern").map(p=>p.metrics.join("|"))};
 });
 const pairCount=rows=>({families:rows.length,pairs:rows.length*9,expected:rows.filter(x=>x.expected).length,
  detected:rows.filter(x=>x.expected&&x.confirmed.includes(x.expected)).length,priorDetected:rows.filter(x=>x.expected&&x.prior.includes(x.expected)).length,
  reports:rows.reduce((s,r)=>s+r.confirmed.length,0),priorReports:rows.reduce((s,r)=>s+r.prior.length,0),exploratory:rows.reduce((s,r)=>s+r.exploratory.length,0),
  ...(rows.every(x=>x.scored)?{falseConfirmed:rows.reduce((s,r)=>s+r.confirmed.filter(p=>p!==r.expected).length,0),falseExploratory:rows.reduce((s,r)=>s+r.exploratory.filter(p=>p!==r.expected?.split("|").slice(0,2).join("|")).length,0)}:{})});
 const ctxRows=newContextCases().map(c=>{const r=observeGuardedContext(c.input);return {id:c.id,mode:c.mode,status:r.status,linear:r.linear?.status,quadratic:r.quadratic?.status,limitation:r.limitation};});
 const feedRows=newFeedbackCases().map(c=>{
  const a=reviewFeedbackPreference({request:c.request,approval:null}),b=reviewFeedbackPreference({request:c.request,approval:a.proposal??null});
  const stale=reviewFeedbackPreference({request:{...c.request,asOf:day(61)},approval:a.proposal??null});
  const reset=reviewFeedbackPreference({request:{...c.request,mode:"reset"},approval:a.proposal??null});
  const matches=t=>c.later.filter(x=>(x.score>t)===x.useful).length;
  return {id:c.id,mode:c.mode,proposal:a.status==="review-required",automatic:a.activeThreshold,approved:b.activeThreshold,stale:stale.activeThreshold,reset:reset.activeThreshold,defaultMatches:matches(3.5),approvedMatches:matches(b.activeThreshold),labels:c.later.length};
 });
 const feedCount=rs=>({n:rs.length,proposals:rs.filter(r=>r.proposal).length,automatic:rs.filter(r=>r.automatic!==3.5).length,approved:rs.filter(r=>r.approved!==3.5).length,stale:rs.filter(r=>r.stale!==3.5).length,reset:rs.filter(r=>r.reset!==3.5).length,defaultMatches:rs.reduce((n,r)=>n+r.defaultMatches,0),approvedMatches:rs.reduce((n,r)=>n+r.approvedMatches,0),labels:rs.reduce((n,r)=>n+r.labels,0)});
 return {pairs:{scored:pairCount(pairRows.filter(r=>r.scored)),byMode:Object.fromEntries(pairModes.map(m=>[m,pairCount(pairRows.filter(r=>r.mode===m))])),rows:pairRows},
  context:{byMode:Object.fromEntries(contextModes.map(m=>[m,Object.fromEntries(["context-sensitivity-flag","retained-under-specified-checks","abstain"].map(s=>[s,ctxRows.filter(r=>r.mode===m&&r.status===s).length]))])),rows:ctxRows},
  feedback:{total:feedCount(feedRows),byMode:Object.fromEntries(feedbackModes.map(m=>[m,feedCount(feedRows.filter(r=>r.mode===m))])),rows:feedRows}};
}
