/** TD-II-01 v0.7 — reproducible experiment inventory and additional synthetic stress.
 * No pooled accuracy metric: different studies use different labels and units.
 */
import {runBenchmark} from "./synthetic-benchmark.mjs";
import {runChangeBenchmark} from "./change-benchmark.mjs";
import {runTrendBenchmark} from "./trend-benchmark.mjs";
import {runAssociationBenchmark} from "./association-benchmark.mjs";
import {runContextBenchmark} from "./contextual-benchmark.mjs";
import {runFeedbackBenchmark} from "./feedback-benchmark.mjs";
import {observeIntegratedAssociation} from "./integrated-association.mjs";
export function runInventory(){
 const a=runBenchmark(),b=runChangeBenchmark(),c=runTrendBenchmark(),d=runAssociationBenchmark(),e=runContextBenchmark(),f=runFeedbackBenchmark();
 return {
  personal:{fixed:a.fixed,adaptive:a.adaptive},
  change:{regression:{v01:b.regression.v01,v02:b.regression.v02},newSynthetic:{v01:b.holdout.v01,v02:b.holdout.v02}},
  trend:{regressionV01:c.regressionV01.total,regressionV02:c.regressionV02.total,newSynthetic:c.newSynthetic.total,groups:c.newSynthetic.groups},
  association:{total:d.total,byMode:d.byMode},
  context:{scored:e.scored,byMode:e.byMode,unscoredStress:e.rows.filter(r=>r.expected==="stress-only").reduce((n,r)=>n+(r.v05==="association-retained"),0)},
  feedback:{total:f.total,stress:{n:f.stress.n,evaluationN:f.stress.evaluationN,fixedMatches:f.stress.fixedMatches,adaptiveMatches:f.stress.adaptiveMatches}}
 };
}
const day=i=>new Date(Date.UTC(2026,9,1+i)).toISOString().slice(0,10);
function rng(seed){let s=seed>>>0;return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296-.5;};}
const seeds=Array.from({length:64},(_,i)=>39077+997*i);
const modes=["independent","persistent-increments","one-linked-pair"];
export function makeFamilyCases(){
 return modes.flatMap(mode=>seeds.map(seed=>{
  const random=rng(seed),levels=Array(6).fill(0),deltas=Array(6).fill(0),history=Array.from({length:6},()=>[]);
  for(let i=0;i<90;i++){
   const innovations=Array.from({length:6},()=>random());
   for(let j=0;j<6;j++)deltas[j]=(mode==="persistent-increments"?.92*deltas[j]:0)+innovations[j];
   if(mode==="one-linked-pair")deltas[3]=deltas[0]+.15*innovations[3];
   for(let j=0;j<6;j++){levels[j]+=deltas[j];history[j].push({day:day(i),value:levels[j]});}
  }
  return {id:mode+"-"+seed,mode,expectedPair:mode==="one-linked-pair"?"core0|health0":null,
   input:{synthetic:true,asOf:day(90),lookbackDays:90,series:history.map((h,j)=>({id:j<3?"core"+j:"health"+(j-3),domain:j<3?"core":"health",history:h}))}};
 }));
}
export function runFamilyStress(){
 const rows=makeFamilyCases().map(c=>{
  const r=observeIntegratedAssociation(c.input);
  if(r.status!=="evaluated")throw new Error("invalid stress fixture");
  const associations=r.pairs.filter(p=>p.status==="observed-association").map(p=>({pair:p.metrics.join("|"),direction:p.direction}));
  const falseAssociations=associations.filter(p=>p.pair!==c.expectedPair||p.direction!=="positive");
  return {id:c.id,mode:c.mode,expectedPair:c.expectedPair,pairCount:r.pairs.length,associations,falseAssociations,
   trueDetected:c.expectedPair===null?null:associations.some(p=>p.pair===c.expectedPair&&p.direction==="positive")};
 });
 const count=rs=>({families:rs.length,pairs:rs.reduce((n,r)=>n+r.pairCount,0),
   expectedPositive:rs.filter(r=>r.expectedPair!==null).length,trueDetected:rs.filter(r=>r.trueDetected===true).length,
   falseAssociations:rs.reduce((n,r)=>n+r.falseAssociations.length,0),
   familiesWithFalseAssociations:rs.filter(r=>r.falseAssociations.length>0).length});
 return {total:count(rows),byMode:Object.fromEntries(modes.map(m=>[m,count(rows.filter(r=>r.mode===m))])),rows};
}
