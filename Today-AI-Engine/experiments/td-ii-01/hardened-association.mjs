/** TD-II-01 v0.7.1 — conservative, synthetic relationship confirmation.
 * Adds a second-difference sensitivity check and chronological replication.
 * Heuristic thresholds, NOT statistical significance or familywise error control.
 * v0.4 remains unchanged. No production integration or causal inference.
 */
import {observeIntegratedAssociation,rankCorrelation} from "./integrated-association.mjs";
const DAY=86400000;
const dayNumber=d=>Date.parse(d+"T00:00:00.000Z")/DAY;
const sensitivityThreshold=pairCount=>pairCount>4?.75:pairCount>1?.7:.65;
function confirm(pair,series,asOf,window,pairCount){
 if(pair.status!=="observed-association")return pair;
 const [a,b]=pair.metrics.map(id=>new Map(series.find(s=>s.id===id).history.filter(r=>r.value!==null).map(r=>[dayNumber(r.day),r.value])));
 const end=dayNumber(asOf),start=end-window;
 const blocks=[[],[],[]],rows=[];
 for(let d=start+2;d<end;d++){
  if(![a,b].every(m=>m.has(d)&&m.has(d-1)&&m.has(d-2)))continue;
  const r=[a,b].map(m=>(m.get(d)-m.get(d-1))-(m.get(d-1)-m.get(d-2)));
  rows.push(r);blocks[Math.min(2,Math.floor((d-start)*3/window))].push(r);
 }
 const threshold=sensitivityThreshold(pairCount);
 const evidence={secondDifferenceCount:rows.length,possibleCount:window-2,blockCounts:blocks.map(r=>r.length),candidatePairCount:pairCount,pooledThreshold:threshold};
 const abstain=(reason,extra={})=>{const {direction,...original}=pair;return {...original,status:"abstain",reason,confirmation:{status:"inconclusive",reason,evidence,...extra}};};
 // Preserve original inference only when non-overlapping chronological thirds have adequate support.
 if(rows.length<24||rows.length/(window-2)<.5||blocks.some(r=>r.length<8))return abstain("insufficient-confirmation-support");
 const rho=r=>rankCorrelation(r.map(v=>v[0]),r.map(v=>v[1]));
 const all=rho(rows),byBlock=blocks.map(rho);
 if(all===null||byBlock.some(v=>v===null))return abstain("constant-second-differences");
 const coefficients={pooled:all,byBlock},sign=pair.direction==="positive"?1:-1;
 if(Math.abs(all)<threshold||Math.sign(all)!==sign||byBlock.some(v=>Math.abs(v)<.5||Math.sign(v)!==sign))
  return abstain("association-not-robust-to-differencing",{coefficients});
 return {...pair,confirmation:{status:"confirmed",evidence,coefficients}};
}
export function observeHardenedAssociation(input){
 const prior=observeIntegratedAssociation(input);
 if(prior.status!=="evaluated")return prior;
 // Raw association is never promoted when v0.4 abstains; only confirmation or additional abstention.
 return {...prior,pairs:prior.pairs.map(p=>confirm(p,input.series,input.asOf,input.lookbackDays,prior.pairs.length))};
}
