/** Fixed design: disjoint seeds, calibration null-only, holdout not used to select threshold. */
import {extractEvidence,reportAt,selectThreshold, wilsonUpper,NULL_MODES} from './calibration-v09.mjs';
const date=i=>new Date(Date.UTC(2041,3,1+i)).toISOString().slice(0,10);
const MODES=[...NULL_MODES,'weak-positive','moderate-positive','moderate-negative','strong-positive','strong-negative','sign-change','missing-block','hidden-driver','shared-cycle'];
const count=m=>NULL_MODES.includes(m)?128:64;
function rng(seed){let x=seed>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return (x+.5)/4294967296;};}
function norm(r){return Math.sqrt(-2*Math.log(r()))*Math.cos(2*Math.PI*r());}
export function makeCases(split){
 if(!['calibration','holdout'].includes(split))throw Error('split');
 return (split==='calibration'?NULL_MODES:MODES).flatMap(mode=>Array.from({length:count(mode)},(_,k)=>{
  const seed=(split==='calibration'?132071:175902731)+MODES.indexOf(mode)*957689+k*104729;
  const r=rng(seed),h=Array.from({length:6},()=>[]),levels=Array(6).fill(0),d=Array(6).fill(0);
  const rho=({'weak-positive':.35,'moderate-positive':.62,'moderate-negative':-.62,'strong-positive':.90,'strong-negative':-.90})[mode];
  for(let i=0;i<90;i++){
   const u=Array.from({length:6},()=>norm(r));
   for(let j=0;j<6;j++){
    const ar=mode==='persistent-null'?.9:mode==='heterogeneous-null'?[.2,.65,.92,.45,.8,.96][j]:0;
    d[j]=ar*d[j]+u[j]*(mode==='heterogeneous-null'?(i<45?.5:1.7):1);
   }
   if(rho!==undefined)d[3]=rho*u[0]+Math.sqrt(1-rho*rho)*u[3];
   if(mode==='sign-change')d[3]=(i<45?.9:-.9)*u[0]+.3*u[3];
   if(mode==='missing-block')d[3]=.9*u[0]+.3*u[3];
   if(mode==='hidden-driver'){const z=norm(r);d[0]=z+.25*u[0];d[3]=z+.25*u[3];}
   if(mode==='shared-cycle'){const z=2.5*Math.sin(i/(5+k%5)+k);d[0]=z+.35*u[0];d[3]=z+.35*u[3];}
   for(let j=0;j<6;j++){levels[j]+=d[j];h[j].push({day:date(i),value:mode==='missing-block'&&j===3&&i>=30&&i<60?null:levels[j]});}
  }
  return {id:split+'-'+mode+'-'+k,split,mode,seed,expected:rho===undefined?null:rho>0?'positive':'negative',
   input:{synthetic:true,lookbackDays:90,asOf:date(90),series:h.map((history,j)=>({id:j<3?'core'+j:'health'+(j-3),domain:j<3?'core':'health',history}))}};
 }));
}
function evaluated(c){const {input,...rest}=c;return {...rest,evidence:extractEvidence(input)};}
export function runCalibration(){
 const cal=makeCases('calibration').map(evaluated);
 const calibration=selectThreshold(cal);
 const hold=makeCases('holdout').map(evaluated);
 const rows=hold.map(c=>{
  const out=reportAt(c.evidence,calibration.threshold),expected=c.expected;
  const isTarget=p=>p.metrics.join('|')==='core0|health0'&&p.direction===expected;
  const prior=out.pairs.filter(p=>p.status==='prior-confirmed');
  const exploratory=out.pairs.filter(p=>p.status==='exploratory-daily');
  const otherReports=[...prior,...exploratory].filter(p=>!expected||!isTarget(p)).length;
  return {id:c.id,mode:c.mode,expected,priorTarget:!!expected&&prior.some(isTarget),
   extraTarget:!!expected&&exploratory.some(isTarget),priorReports:prior.length,exploratoryReports:exploratory.length,otherReports,
   targetPrior:prior.some(p=>p.metrics.join('|')==='core0|health0'),targetExploratory:exploratory.some(p=>p.metrics.join('|')==='core0|health0'),
   reports:[...prior,...exploratory].map(p=>({pair:p.metrics.join('|'),tier:p.status,direction:p.direction,score:p.support?.score??null}))};
 });
 const holdout=MODES.map(mode=>{
  const set=rows.filter(r=>r.mode===mode),n=set.length,k=set.filter(r=>r.priorReports+r.exploratoryReports>0).length;
  return {mode,n,priorTarget:set.filter(r=>r.priorTarget).length,extraTarget:set.filter(r=>r.extraTarget).length,
   targetPrior:set.filter(r=>r.targetPrior).length,targetExploratory:set.filter(r=>r.targetExploratory).length,
   priorReports:set.reduce((a,r)=>a+r.priorReports,0),exploratoryReports:set.reduce((a,r)=>a+r.exploratoryReports,0),
   otherReportFamilies:set.filter(r=>r.otherReports>0).length,reportFamilies:k,
   ...(NULL_MODES.includes(mode)?{nullFamilyUpper95:wilsonUpper(k,n),qualified:wilsonUpper(k,n)<=calibration.cap}:{})};
 });
 return {calibration,holdout,rows};
}
