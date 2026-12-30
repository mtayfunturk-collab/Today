import {contextSensitivity,replicateDiscovery} from './context-replication-v091.mjs';
const day=i=>new Date(Date.UTC(2043,0,1+i)).toISOString().slice(0,10);
function rng(seed){let x=seed>>>0;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return ((x>>>0)+.5)/4294967296;};}
function normal(r){return Math.sqrt(-2*Math.log(r()))*Math.cos(2*Math.PI*r());}
const contextModes=['linear','shifted-square','lagged','retained','weak-retained','hidden','missing'];
const replicateModes=['weak','moderate','strong','null','persistent-null','reversal'];
function contextCase(mode,k,cohort=0){
 const r=rng(390721+contextModes.indexOf(mode)*850921+k*193939+cohort*71819179),h=[[],[]],z=[],levels=[0,0,0];let prev=0;
 for(let i=0;i<90;i++){
  const u=normal(r),v=normal(r),w=normal(r),hidden=normal(r);
  let a,b;
  if(mode==='linear'||mode==='missing'){a=2*w+.35*u;b=2*w+.35*v;}
  else if(mode==='shifted-square'){const c=(w+1.2)**2;a=c+.35*u;b=c+.35*v;}
  else if(mode==='lagged'){a=2*prev+.35*u;b=2*prev+.35*v;}
  else if(mode==='hidden'){a=2*hidden+.35*u;b=2*hidden+.35*v;}
  else if(mode==='weak-retained'){a=u+.3*w;b=.35*u+.94*v+.3*w;}
  else {a=u+.3*w;b=.85*u+.3*v+.3*w;}
  prev=w;levels[0]+=a;levels[1]+=b;levels[2]+=w;
  h[0].push({day:day(i),value:levels[0]});h[1].push({day:day(i),value:levels[1]});
  z.push({day:day(i),value:mode==='missing'&&i%3===0?null:levels[2]});
 }
 return {input:{synthetic:true,asOf:day(90),lookbackDays:90,series:h.map((history,j)=>({id:j?'sleep':'core',domain:j?'health':'core',history}))},context:mode==='hidden'?null:{id:'measured',kind:'synthetic-numeric-context',history:z}};
}
function periodCase(mode,k,period){
 const r=rng(91083721+replicateModes.indexOf(mode)*1270319+k*104729+period*5710039),h=Array.from({length:6},()=>[]),levels=Array(6).fill(0),d=Array(6).fill(0);
 let rho=({weak:.35,moderate:.62,strong:.90,reversal:period?-.75:.75})[mode];
 for(let i=0;i<90;i++){
  const u=Array.from({length:6},()=>normal(r));
  for(let j=0;j<6;j++)d[j]=(mode==='persistent-null'?.9*d[j]:0)+u[j];
  if(rho!==undefined)d[3]=rho*u[0]+Math.sqrt(1-rho*rho)*u[3];
  for(let j=0;j<6;j++){levels[j]+=d[j];h[j].push({day:day(period*90+i),value:levels[j]});}
 }
 return {synthetic:true,lookbackDays:90,asOf:day((period+1)*90),series:h.map((history,j)=>({id:j<3?'core'+j:'health'+(j-3),domain:j<3?'core':'health',history}))};
}
export {contextCase,periodCase};
export function runV091(){
 const contextRows=contextModes.flatMap(mode=>Array.from({length:64},(_,k)=>({mode,k,...(()=>{const c=contextCase(mode,k,1);return contextSensitivity(c.input,c.context);})()})));
 const context=contextModes.map(mode=>{const rs=contextRows.filter(x=>x.mode===mode);return {mode,n:rs.length,prior:rs.filter(x=>x.originalTier!=='abstain').length,sensitive:rs.filter(x=>x.status==='context-sensitive').length,dominated:rs.filter(x=>x.status==='context-dominated').length,retained:rs.filter(x=>x.status==='retained-under-specified-checks').length,inconclusive:rs.filter(x=>x.status==='context-inconclusive').length,unmeasured:rs.filter(x=>x.status==='context-not-measured').length,noCandidate:rs.filter(x=>x.status==='no-prior-candidate').length};});
 const replicaRows=replicateModes.flatMap(mode=>Array.from({length:96},(_,k)=>{
  const q=replicateDiscovery(periodCase(mode,k,0),periodCase(mode,k,1));if(q.status!=='evaluated')throw Error('invalid period');
  const target=p=>p.metrics.join('|')==='core0|health0'&&p.direction==='positive';
  return {mode,k,priorTarget:q.pairs.filter(p=>target(p)&&p.originalTier==='prior-confirmed').length,exploreTarget:q.pairs.filter(p=>target(p)&&p.originalTier==='exploratory-daily').length,replicateTarget:q.pairs.filter(p=>target(p)&&p.replication==='replicated-exploratory').length,otherExplore:q.pairs.filter(p=>(mode.endsWith('null')||!target(p))&&p.originalTier==='exploratory-daily').length,otherReplicate:q.pairs.filter(p=>(mode.endsWith('null')||!target(p))&&p.replication==='replicated-exploratory').length};
 }));
 const replication=replicateModes.map(mode=>{const rs=replicaRows.filter(x=>x.mode===mode);return {mode,n:rs.length,...Object.fromEntries(['priorTarget','exploreTarget','replicateTarget','otherExplore','otherReplicate'].map(key=>[key,rs.reduce((a,x)=>a+x[key],0)]))};});
 return {context,replication,contextRows,replicaRows};
}
