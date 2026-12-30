/** TD-II-01 v0.5 — synthetic context sensitivity, never causal inference.
 * One explicit numeric context, two Core/Health series. No production adapter.
 */
import {observeIntegratedAssociation,rankCorrelation} from "./integrated-association.mjs";
const DAY=86400000;
const keys=(o,k)=>o!==null&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).sort().join(",")===k;
const invalid=reason=>({status:"invalid-input",reason});
function dayNumber(d){
 if(typeof d!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(d))return null;
 const ms=Date.parse(d+"T00:00:00.000Z");
 return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===d?ms/DAY:null;
}
function support(rows,possible){
 return rows.all.length>=24&&rows.all.length/possible>=.5&&rows.earlier.length>=8&&rows.recent.length>=8;
}
function rankStats(rows){
 const a=rows.map(r=>r[0]),b=rows.map(r=>r[1]),c=rows.map(r=>r[2]);
 const raw=rankCorrelation(a,b),ac=rankCorrelation(a,c),bc=rankCorrelation(b,c);
 if(raw===null||ac===null||bc===null)return null;
 const va=1-ac*ac,vb=1-bc*bc;
 // An almost perfectly explained rank vector cannot support a stable residual.
 if(va<.1||vb<.1)return {raw,adjusted:null};
 const adjusted=Math.max(-1,Math.min(1,(raw-ac*bc)/Math.sqrt(va*vb)));
 return {raw,adjusted};
}
function replicated(v,pooled=.65,half=.5){
 return Math.abs(v[0])>=pooled&&Math.abs(v[1])>=half&&Math.abs(v[2])>=half
  &&Math.sign(v[0])===Math.sign(v[1])&&Math.sign(v[0])===Math.sign(v[2]);
}
export function observeContextualAssociation(input){
 if(!keys(input,"asOf,context,lookbackDays,series,synthetic")||input.synthetic!==true)
  return invalid("synthetic-request-required");
 if(!Array.isArray(input.series)||input.series.length!==2)return invalid("requires-one-cross-domain-pair");
 const {asOf,lookbackDays,series,synthetic,context}=input;
 // Reuse the v0.4 data contract and full-history result.
 const prior=observeIntegratedAssociation({asOf,lookbackDays,series,synthetic});
 if(prior.status!=="evaluated")return prior;
 if(!keys(context,"history,id,kind")||context.kind!=="synthetic-numeric-context"
  ||typeof context.id!=="string"||!/^[a-z][a-z0-9_-]{0,39}$/.test(context.id)
  ||series.some(s=>s.id===context.id)||!Array.isArray(context.history)||context.history.length>366)
  return invalid("invalid-context");
 const end=dayNumber(asOf),start=end-lookbackDays,mid=end-Math.floor(lookbackDays/2);
 const seen=new Set(),c=new Map();
 for(const row of context.history){
  if(!keys(row,"day,value"))return invalid("invalid-context-row");
  const d=dayNumber(row.day);
  if(d===null||d>=end||seen.has(d))return invalid("invalid-context-day");
  seen.add(d);
  if(row.value!==null&&(typeof row.value!=="number"||!Number.isFinite(row.value)||Math.abs(row.value)>1e9))
   return invalid("invalid-context-value");
  if(d>=start&&row.value!==null)c.set(d,row.value);
 }
 // Only days where both metrics and context have consecutive observations.
 const [a,b]=[...series].sort((x,y)=>x.id<y.id?-1:1).map(s=>new Map(s.history.filter(r=>r.value!==null).map(r=>[dayNumber(r.day),r.value])));
 const rows={all:[],earlier:[],recent:[]};
 for(let d=start+1;d<end;d++){
  if(![a,b,c].every(m=>m.has(d)&&m.has(d-1)))continue;
  const t=[a,b,c].map(m=>m.get(d)-m.get(d-1));
  rows.all.push(t);rows[d<mid?"earlier":"recent"].push(t);
 }
 const result={metrics:prior.pairs[0].metrics,context:context.id,
  evidence:{originalPairChanges:prior.pairs[0].evidence.pairedChanges,alignedTripleChanges:rows.all.length,possibleChanges:lookbackDays-1,earlierChanges:rows.earlier.length,recentChanges:rows.recent.length},
  originalPairStatus:prior.pairs[0].status};
 const abstain=reason=>({...result,status:"abstain",reason});
 if(!support(rows,lookbackDays-1))return abstain("insufficient-context-support");
 const stats=[rows.all,rows.earlier,rows.recent].map(rankStats);
 if(stats.some(s=>s===null))return abstain("constant-change-series");
 if(stats.some(s=>s.adjusted===null))return abstain("context-collinearity");
 const raw=stats.map(s=>s.raw),adjusted=stats.map(s=>s.adjusted);
 const coefficients={raw:{pooled:raw[0],earlier:raw[1],recent:raw[2]},adjusted:{pooled:adjusted[0],earlier:adjusted[1],recent:adjusted[2]}};
 const output={...result,coefficients};
 if(!replicated(raw)||prior.pairs[0].status!=="observed-association"||Math.sign(raw[0])!==(prior.pairs[0].direction==="positive"?1:-1))
  return {...output,status:"abstain",reason:"no-replicated-original-association"};
 if(replicated(adjusted)&&Math.sign(adjusted[0])===Math.sign(raw[0]))
  return {...output,status:"association-retained",direction:raw[0]>0?"positive":"negative"};
 // Reversal or attenuation is a sensitivity signal, not an explanation.
 if(replicated(adjusted)&&Math.sign(adjusted[0])!==Math.sign(raw[0]))
  return {...output,status:"context-sensitive",reason:"adjusted-direction-reversal"};
 if(Math.abs(adjusted[0])<=.35&&Math.abs(raw[0])-Math.abs(adjusted[0])>=.3&&Math.abs(adjusted[1])<=.5&&Math.abs(adjusted[2])<=.5)
  return {...output,status:"context-sensitive",reason:"adjusted-association-attenuated"};
 return {...output,status:"abstain",reason:"adjusted-association-inconclusive"};
}
