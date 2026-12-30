/** Synthetic-only empirical calibration of a separate exploratory daily-change tier.
 * No individual confidence probability, no automatic promotion or runtime connection.
 */
import {observeGuardedMultiscale} from './guarded-multiscale.mjs';
import {rankCorrelation} from './integrated-association.mjs';
const D=86400000;
const day=d=>Date.parse(d+'T00:00:00Z')/D;
export const GRID=Object.freeze([.25,.30,.35,.40,.45,.50,.55,.60,.65,.70,.75,.80,.85,.90,1.01]);
export const NULL_MODES=Object.freeze(['white-null','persistent-null','heterogeneous-null']);
const CAP=.05;
export function wilsonUpper(k,n){
 if(!Number.isInteger(k)||!Number.isInteger(n)||n<1||k<0||k>n)throw new Error('invalid count');
 const z=1.959963984540054,p=k/n,z2=z*z;
 return Math.min(1,(p+z2/(2*n)+z*Math.sqrt(p*(1-p)/n+z2/(4*n*n)))/(1+z2/n));
}
function scorePair(a,b,start,end){
 const first=[[],[],[]],second=[[],[],[]];
 for(let t=start+1;t<end;t++){
  if(![a,b].every(m=>m.has(t)&&m.has(t-1)))continue;
  const j=Math.min(2,Math.floor((t-start)*3/(end-start)));
  first[j].push([a.get(t)-a.get(t-1),b.get(t)-b.get(t-1)]);
  if(t>start+1&&[a,b].every(m=>m.has(t-2)))second[j].push([a.get(t)-2*a.get(t-1)+a.get(t-2),b.get(t)-2*b.get(t-1)+b.get(t-2)]);
 }
 const f=first.flat(),s=second.flat();
 // No gap filling; require 80% overall and at least 70% in each third of possible positions.
 const total=end-start,possible=[0,0,0],possible2=[0,0,0];
 for(let t=start+1;t<end;t++){const j=Math.min(2,Math.floor((t-start)*3/total));possible[j]++;if(t>start+1)possible2[j]++;}
 if(f.length<36||s.length<36||f.length/(total-1)<.8||s.length/(total-2)<.8||
    first.some((x,j)=>x.length<12||x.length/possible[j]<.7)||second.some((x,j)=>x.length<12||x.length/possible2[j]<.7))
  return null;
 const rho=x=>rankCorrelation(x.map(v=>v[0]),x.map(v=>v[1]));
 const coeff=[rho(f),rho(s),...first.map(rho),...second.map(rho)];
 if(coeff.some(x=>x===null||x===0)||coeff.some(x=>Math.sign(x)!==Math.sign(coeff[0])))return null;
 // Pooled magnitude and replication in chronological thirds. Not a p-value.
 const score=Math.min(Math.abs(coeff[0]),Math.abs(coeff[1]),...coeff.slice(2).map(x=>Math.min(1,Math.abs(x)*1.35)));
 return {score,direction:coeff[0]>0?'positive':'negative',coefficients:coeff,pairedChanges:f.length,pairedSecond:s.length};
}
export function extractEvidence(input){
 const prior=observeGuardedMultiscale(input);
 if(prior.status!=='evaluated')return prior;
 const end=day(input.asOf),start=end-input.lookbackDays;
 const maps=new Map(input.series.map(s=>[s.id,new Map(s.history.filter(r=>r.value!==null).map(r=>[day(r.day),r.value]))]));
 return {status:'evaluated',pairs:prior.pairs.map(p=>({metrics:p.metrics,priorStatus:p.status,priorDirection:p.direction??null,
  priorSlow:p.scale?.status==='exploratory-slow-pattern',support:scorePair(...p.metrics.map(id=>maps.get(id)),start,end)}))};
}
export function reportAt(evidence,threshold){
 if(evidence.status!=='evaluated')return evidence;
 if(!GRID.includes(threshold))return {status:'invalid-threshold'};
 return {status:'evaluated',pairs:evidence.pairs.map(p=>{
  const confirmed=p.priorStatus==='observed-association';
  const exploratory=!confirmed&&!p.priorSlow&&threshold<=1&&p.support&&p.support.score>=threshold;
  return {...p,status:confirmed?'prior-confirmed':exploratory?'exploratory-daily':'abstain',
   direction:confirmed?p.priorDirection:exploratory?p.support.direction:null,
   uncertainty:'synthetic empirical tier; not a probability or causal inference'};
 })};
}
export function selectThreshold(rows){
 // Each family has nine pairs; one or many reports count once per family.
 // Threshold chosen solely on calibration nulls, never on holdout.
 if(!Array.isArray(rows)||rows.length!==384||new Set(rows.map(r=>r.id)).size!==384||
   NULL_MODES.some(m=>rows.filter(r=>r.mode===m).length!==128)||rows.some(r=>r.split!=='calibration'||!NULL_MODES.includes(r.mode)||r.evidence.status!=='evaluated'))
  throw Error('calibration null families only');
 const grid=GRID.map(threshold=>({threshold,byMode:NULL_MODES.map(mode=>{
  const set=rows.filter(r=>r.mode===mode),n=set.length,k=set.filter(r=>reportAt(r.evidence,threshold).pairs.some(p=>p.status!=='abstain')).length;
  return {mode,n,k,upper95:wilsonUpper(k,n)};
 })}));
 const selected=grid.find(c=>c.byMode.every(m=>m.upper95<=CAP));
 return {threshold:selected?.threshold??1.01,qualified:Boolean(selected),cap:CAP,grid};
}
