import {observeHardenedAssociation as hardened} from "./hardened-association.mjs";
import {observeIntegratedAssociation as prior} from "./integrated-association.mjs";
import {makeFamilyCases} from "./whole-suite-benchmark.mjs";
import {makeCases as originalCases} from "./association-benchmark.mjs";
const day=i=>new Date(Date.UTC(2026,11,1+i)).toISOString().slice(0,10);
function rng(seed){let s=seed>>>0;return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296-.5;};}
const modes=["independent","persistent-independent","linked-positive","linked-negative","slow-shared-pattern","sparse-linked","shared-hidden-driver","value-dependent-missingness"];
const seeds=Array.from({length:32},(_,i)=>81211+1297*i);
export function makeNewCases(){
 return modes.flatMap(mode=>seeds.map(seed=>{
  const r=rng(seed),level=Array(6).fill(0),delta=Array(6).fill(0),history=Array.from({length:6},()=>[]);
  const sign=mode==="linked-negative"?-1:1;
  for(let i=0;i<90;i++){
   const u=Array.from({length:6},()=>r()),hidden=r();
   for(let j=0;j<6;j++)delta[j]=(mode==="persistent-independent"?.96*delta[j]:0)+u[j];
   if(["linked-positive","linked-negative","sparse-linked","value-dependent-missingness"].includes(mode))delta[3]=sign*delta[0]+.2*u[3];
   if(mode==="slow-shared-pattern"){const smooth=2*Math.sin(i/8);delta[0]=smooth+.3*u[0];delta[3]=smooth+.3*u[3];}
   if(mode==="shared-hidden-driver"){delta[0]=3*hidden+.2*u[0];delta[3]=3*hidden+.2*u[3];}
   for(let j=0;j<6;j++){
    level[j]+=delta[j];const missing=j===3&&(mode==="sparse-linked"&&i%3===0||mode==="value-dependent-missingness"&&delta[3]>.2);
    history[j].push({day:day(i),value:missing?null:level[j]});
   }
  }
  const expected=["linked-positive","linked-negative"].includes(mode)?{pair:"core0|health0",direction:sign>0?"positive":"negative"}:null;
  const stressOnly=["slow-shared-pattern","shared-hidden-driver","value-dependent-missingness","sparse-linked"].includes(mode);
  return {id:mode+"-"+seed,mode,expected,stressOnly,input:{synthetic:true,asOf:day(90),lookbackDays:90,series:history.map((h,j)=>({id:j<3?"core"+j:"health"+(j-3),domain:j<3?"core":"health",history:h}))}};
 }));
}
function evaluate(cases){
 const rows=cases.map(c=>{
  const a=prior(c.input),b=hardened(c.input);
  const summarize=r=>r.pairs.filter(p=>p.status==="observed-association").map(p=>({pair:p.metrics.join("|"),direction:p.direction}));
  return {id:c.id,mode:c.mode,expected:c.expected??null,stressOnly:c.stressOnly??false,prior:summarize(a),hardened:summarize(b),pairCount:a.pairs.length,
    confirmationAbstentions:b.pairs.filter(p=>p.confirmation?.status==="inconclusive").map(p=>({pair:p.metrics.join("|"),reason:p.reason}))};
 });
 const counts=rs=>({families:rs.length,pairs:rs.reduce((s,r)=>s+r.pairCount,0),expectedLinked:rs.filter(r=>r.expected).length,
  ...Object.fromEntries(["prior","hardened"].map(k=>[k,{detected:rs.filter(r=>r.expected&&r[k].some(p=>p.pair===r.expected.pair&&p.direction===r.expected.direction)).length,
    reported:rs.reduce((n,r)=>n+r[k].length,0),
    falseAssociations:rs.reduce((n,r)=>n+r[k].filter(p=>!r.expected||p.pair!==r.expected.pair||p.direction!==r.expected.direction).length,0)}]))});
 return {scored:counts(rows.filter(r=>!r.stressOnly)),stress:rows.filter(r=>r.stressOnly).length,
  byMode:Object.fromEntries([...new Set(rows.map(r=>r.mode))].map(m=>{const sub=rows.filter(r=>r.mode===m);const a=counts(sub);if(sub[0].stressOnly){delete a.prior.falseAssociations;delete a.hardened.falseAssociations;}return [m,a];})),rows};
}
export function runHardenedBenchmark(){
 const regression=makeFamilyCases().map(c=>({...c,expected:c.expectedPair?{pair:c.expectedPair,direction:"positive"}:null}));
 const historical=originalCases().map(c=>{const pair=c.input.series.map(s=>s.id).sort().join("|");return {...c,expected:c.expected==="abstain"?null:{pair,direction:c.expected}};});
 return {regression:evaluate(regression),historical:evaluate(historical),newSynthetic:evaluate(makeNewCases())};
}
