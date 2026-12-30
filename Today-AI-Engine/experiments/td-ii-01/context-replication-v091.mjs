/** v0.9.1 isolated context sensitivity and independent-period discovery replication.
 * No direct/causal relationship is ever established. No runtime use.
 */
import {extractEvidence,reportAt} from './calibration-v09.mjs';
const DAY=86400000;
function day(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;const t=Date.parse(s+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s?t/DAY:null;}
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0), avg=a=>a.reduce((s,x)=>s+x,0)/a.length;
function ranks(v){const ix=v.map((x,i)=>({x,i})).sort((a,b)=>a.x-b.x);const r=Array(v.length);for(let i=0;i<ix.length;){let j=i+1;while(j<ix.length&&ix[j].x===ix[i].x)j++;for(let k=i;k<j;k++)r[ix[k].i]=(i+j-1)/2;i=j;}return r;}
function centered(v){const a=avg(v);return v.map(x=>x-a);}
function project(v,basis){let r=[...v];for(const q of basis){const w=dot(r,q);r=r.map((x,i)=>x-w*q[i]);}return r;}
function rho(a,b){const n=dot(a,a)*dot(b,b);return n>1e-12?Math.max(-1,Math.min(1,dot(a,b)/Math.sqrt(n))):null;}
function stats(rows){
 // Joint adjustment in the original numeric space, then rank residuals.
 // Fitting and evaluation use the same block; a sensitivity check, not out-of-sample prediction.
 const av=rows.map(r=>r[0]),bv=rows.map(r=>r[1]),ar=centered(av),br=centered(bv),basis=[];
 for(let j=2;j<6;j++){
  const v=centered(rows.map(r=>r[j])),norm=Math.sqrt(dot(v,v));
  if(norm===0)continue;
  const r=project(v.map(x=>x/norm),basis),n=Math.sqrt(dot(r,r));
  if(n>1e-8)basis.push(r.map(x=>x/n));
 }
 const a=project(ar,basis),b=project(br,basis),raw=rho(centered(ranks(av)),centered(ranks(bv)));
 if(raw===null||dot(ar,ar)<=1e-12||dot(br,br)<=1e-12)return null;
 const variance=[dot(a,a)/dot(ar,ar),dot(b,b)/dot(br,br)];
 const adjusted=rho(centered(ranks(a)),centered(ranks(b)));
 return {raw,adjusted,variance,rank:basis.length,dominated:variance.some(v=>v<.10)};
}
export function contextSensitivity(input,context){
 const old=reportAt(extractEvidence(input),.30);
 if(old.status!=='evaluated'||input.series.length!==2||old.pairs.length!==1)return {status:'invalid-input'};
 const original=old.pairs[0],base={originalTier:original.status,direction:original.direction,limitation:'unmeasured-context-not-excluded-no-causal-attribution'};
 if(context===null)return {...base,status:'context-not-measured'};
 if(context?.kind!=='synthetic-numeric-context'||typeof context.id!=='string'||!/^[a-z][a-z0-9_-]{0,39}$/.test(context.id)||input.series.some(s=>s.id===context.id)||!Array.isArray(context.history)||context.history.length>366)return {status:'invalid-input'};
 const end=day(input.asOf),start=end-input.lookbackDays,seen=new Set(),z=new Map();
 for(const r of context.history){
  const d=day(r?.day);if(d===null||d>=end||seen.has(d)||!(r.value===null||typeof r.value==='number'&&Number.isFinite(r.value)&&Math.abs(r.value)<=1e9))return {status:'invalid-input'};
  seen.add(d);if(d>=start&&r.value!==null)z.set(d,r.value);
 }
 if(original.status==='abstain')return {...base,status:'no-prior-candidate'};
 const maps=original.metrics.map(id=>new Map(input.series.find(s=>s.id===id).history.filter(r=>r.value!==null).map(r=>[day(r.day),r.value])));
 const rows=[[],[]];
 for(let t=start+2;t<end;t++){
  if(!maps.every(m=>m.has(t)&&m.has(t-1))||![t,t-1,t-2].every(d=>z.has(d)))continue;
  const c=z.get(t)-z.get(t-1),l=z.get(t-1)-z.get(t-2);
  rows[t<start+Math.floor((end-start)/2)?0:1].push([...maps.map(m=>m.get(t)-m.get(t-1)),c,c*c,l,l*l]);
 }
 const total=rows.flat(),counts=rows.map(r=>r.length);
 if(total.length/(end-start-2)<.8||counts.some(n=>n<25))return {...base,status:'context-inconclusive',reason:'insufficient-aligned-support',counts};
 const s=[total,...rows].map(stats);if(s.some(x=>x===null))return {...base,status:'context-inconclusive',reason:'collinear-or-constant',counts};
 const sign=original.direction==='positive'?1:-1,raw=s.map(x=>sign*x.raw);
 if(s.some(x=>x.dominated))return {...base,status:'context-dominated',reason:'small-residual-variance',counts,variance:s.map(x=>x.variance)};
 if(s.some(x=>x.adjusted===null))return {...base,status:'context-inconclusive',reason:'constant-residual',counts};
 const adj=s.map(x=>sign*x.adjusted);
 const result={...base,counts,raw,adjusted:adj};
 if(raw[0]<.30||raw.slice(1).some(x=>x<=0))return {...result,status:'context-inconclusive',reason:'aligned-association-not-replicated'};
 if((Math.abs(adj[0])<=.25&&raw[0]-Math.abs(adj[0])>=.25&&adj.slice(1).every(x=>Math.abs(x)<=.40))||(adj[0]<=-.30&&adj.slice(1).every(x=>x<-.10)))return {...result,status:'context-sensitive'};
 if(adj[0]>=.35&&adj.slice(1).every(x=>x>=.20))return {...result,status:'retained-under-specified-checks'};
 return {...result,status:'context-inconclusive',reason:'residual-evidence-uncertain'};
}
export function replicateDiscovery(first,second){
 const a=reportAt(extractEvidence(first),.30),b=reportAt(extractEvidence(second),.30);
 if(a.status!=='evaluated'||b.status!=='evaluated')return {status:'invalid-input'};
 // Second period must be non-overlapping; metric identity/domain must be identical.
 const signature=x=>x.series.map(s=>s.domain+':'+s.id).sort().join('|');
 if(day(second.asOf)-second.lookbackDays<day(first.asOf)||signature(first)!==signature(second))return {status:'invalid-input'};
 return {status:'evaluated',pairs:a.pairs.map(p=>{
  const q=b.pairs.find(x=>x.metrics.join('|')===p.metrics.join('|'));
  const replicated=p.status==='exploratory-daily'&&q?.status!=='abstain'&&p.direction===q?.direction;
  return {metrics:p.metrics,originalTier:p.status,direction:p.direction,replication: p.status==='prior-confirmed'?'prior-descriptive':replicated?'replicated-exploratory':p.status==='exploratory-daily'?'single-period-exploratory':'not-applicable'};
 })};
}
