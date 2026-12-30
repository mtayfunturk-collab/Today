/** TD-II-01 v0.7.2 — separate exploratory scale and coverage gate.
 * Never promotes slower pattern to confirmed relationship; no causal claims.
 */
import {observeHardenedAssociation} from "./hardened-association.mjs";
import {rankCorrelation} from "./integrated-association.mjs";
const DAY=86400000, day=d=>Date.parse(d+"T00:00:00Z")/DAY;
const signOf=s=>s==="positive"?1:-1;
export function observeGuardedMultiscale(input){
 const prior=observeHardenedAssociation(input);
 if(prior.status!=="evaluated")return prior;
 const end=day(input.asOf),start=end-input.lookbackDays;
 const maps=new Map(input.series.map(s=>[s.id,new Map(s.history.filter(r=>r.value!==null).map(r=>[day(r.day),r.value]))]));
 return {...prior,pairs:prior.pairs.map(p=>{
  // Only pre-existing v0.4 candidates may reach exploratory scale; do not reverse original abstentions.
  if(p.status!=="observed-association"&&!p.confirmation)return p;
  const [a,b]=p.metrics.map(id=>maps.get(id));
  // Calendar-level support, conservative guard; does not identify MNAR.
  let aN=0,bN=0,both=0;const thirds=[0,0,0],possible=[0,0,0];
  for(let t=start+1;t<end;t++){
   const j=Math.min(2,Math.floor((t-start)*3/input.lookbackDays));
   possible[j]++;
   const ha=a.has(t)&&a.has(t-1),hb=b.has(t)&&b.has(t-1);
   aN+=Number(ha);bN+=Number(hb);
   if(ha&&hb){both++;thirds[j]++;}
  }
  const coverage={pairedChanges:both,possibleChanges:input.lookbackDays-1,individualChanges:[aN,bN],thirds,possibleThirds:possible};
  const abstain=(reason,extra={})=>{const {direction,...rest}=p;return {...rest,status:"abstain",reason,scale:{status:"inconclusive",coverage,...extra}};};
  if(both/(input.lookbackDays-1)<.8||thirds.some((n,i)=>n/possible[i]<.7))
   return abstain("coverage-sensitivity");
  if(p.status==="observed-association")return {...p,scale:{status:"daily-confirmed",coverage,limitation:"unmeasured-context-not-excluded"}};
  if(p.reason!=="association-not-robust-to-differencing")return p;
  // Non-overlapping 5-day increments, no partial block or gap filling.
  const blocks=[],segments=[[],[],[]];
  for(let t=end-5;t>=start+1;t-=5){
   let complete=true;
   for(let d=t-1;d<t+5;d++)if(!a.has(d)||!b.has(d))complete=false;
   if(!complete)continue;
   const pair=[a.get(t+4)-a.get(t-1),b.get(t+4)-b.get(t-1)];
   const j=Math.min(2,Math.floor((t+2-start)*3/input.lookbackDays));
   blocks.push(pair);segments[j].push(pair);
  }
  const evidence={blockCount:blocks.length,segmentCounts:segments.map(s=>s.length),blockDays:5};
  if(blocks.length<12||segments.some(s=>s.length<4))return abstain("insufficient-slow-scale-support",{evidence});
  const rho=rs=>rankCorrelation(rs.map(r=>r[0]),rs.map(r=>r[1]));
  const pooled=rho(blocks),split=segments.map(rho);
  const originalSign=Math.sign(p.coefficients.pooled);
  if(pooled===null||split.some(x=>x===null)||Math.abs(pooled)<.8||Math.sign(pooled)!==originalSign||split.some(x=>Math.abs(x)<.6||Math.sign(x)!==originalSign))
   return abstain("slow-scale-not-replicated",{evidence});
  return {...abstain("daily-confirmation-not-met",{evidence,pooled,split}),scale:{status:"exploratory-slow-pattern",coverage,evidence,pooled,split,limitation:"not-confirmed-unmeasured-context-not-excluded"}};
 })};
}
