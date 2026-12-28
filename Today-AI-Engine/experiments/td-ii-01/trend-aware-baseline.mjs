/**
 * TD-II-01 v0.3 — cautious recent trend and unresolved-change observation.
 * Uses only dated numeric history. No forecasting, causal or clinical claims.
 * This experimental module is not imported by production.
 */
import {observeChangeAware as observe} from "./change-aware-baseline.mjs";
import {observePersonalBaseline as personal} from "./personal-baseline.mjs";
const D=86400000, SCALE=1.4826;
const dayNum=day=>Date.parse(day+"T00:00:00.000Z")/D;
function median(v){
 const s=[...v].sort((a,b)=>a-b),m=Math.floor(s.length/2);
 return s.length%2?s[m]:(s[m-1]+s[m])/2;
}
function dispersion(values,c=median(values)){return median(values.map(v=>Math.abs(v-c)));}
function evidenceDays(rows){return Object.freeze(rows.map(r=>r.day).sort());}
export function observeTrendAware(input){
 const prior=observe(input);
 if(prior.status!=="observed") return prior;
 // A supported abrupt shift from v0.2 takes precedence.
 if(prior.referenceWindowDays===10 || prior.evidence.lookbackDays!==30)
   return Object.freeze({...prior,trend:Object.freeze({status:"not-assessed",reason:"existing-reference"})});
 const end=dayNum(input.current.day);
 const recent=[],earlier=[];
 for(const row of input.history){
  const t=dayNum(row.day);
  if(row.value===null||t<end-30) continue;
  (t>=end-10?recent:earlier).push({...row,t});
 }
 recent.sort((a,b)=>a.t-b.t); earlier.sort((a,b)=>a.t-b.t);
 const support={recentEvidenceDays:evidenceDays(recent),earlierEvidenceDays:evidenceDays(earlier)};
 const fall=reason=>Object.freeze({...prior,trend:Object.freeze({status:"inconclusive",reason,...support})});
 const uncertain=reason=>Object.freeze({status:"abstain",reason,evidence:prior.evidence,
   referenceWindowDays:30,trend:Object.freeze({status:"unresolved-change",reason,...support})});
 if(earlier.length<12||recent.length<2) return fall("insufficient-window-support");
 const ec=median(earlier.map(r=>r.value)), em=dispersion(earlier.map(r=>r.value),ec);
 if(em<=0) return fall("zero-earlier-dispersion");
 const scale=SCALE*em;
 const clearGroup=rows=>{
   if(rows.length<2) return false;
   const ds=rows.map(r=>(r.value-ec)/scale);
   const center=median(ds);
   return Math.abs(center)>2.5&&ds.filter(d=>Math.sign(d)===Math.sign(center)&&Math.abs(d)>1.5).length/rows.length>=0.75;
 };
 // Sparse recent data can signal change but cannot establish a reliable new reference.
 if(recent.length<7||end-recent.at(-1).t>2){
   return clearGroup(recent)?uncertain("sparse-change-evidence"):fall("insufficient-recent-support");
 }
 const latest=recent.filter(r=>r.t>=end-4),before=recent.filter(r=>r.t<end-4);
 const sharpLateJump=recent.some((r,i)=>i>0&&r.t>=end-4&&r.t-recent[i-1].t<=2
   && Math.abs(r.value-recent[i-1].value)>4*scale*(r.t-recent[i-1].t));
 if(sharpLateJump&&latest.length>=3&&before.length>=3&&clearGroup(latest)&&!clearGroup(before))
   return uncertain("provisional-late-change");
 const span=recent.at(-1).t-recent[0].t;
 if(span>=7){
   const slopes=[];
   for(let i=0;i<recent.length;i++) for(let j=i+1;j<recent.length;j++)
     slopes.push((recent[j].value-recent[i].value)/(recent[j].t-recent[i].t));
   const slope=median(slopes);
   const agreement=slopes.filter(s=>Math.sign(s)===Math.sign(slope)&&s!==0).length/slopes.length;
   // Anchor fit to last observed day, never extrapolate to current date.
   const anchorDay=recent.at(-1).t;
   const anchor=median(recent.map(r=>r.value-slope*(r.t-anchorDay)));
   const residuals=recent.map(r=>r.value-(anchor+slope*(r.t-anchorDay)));
   const residualMad=dispersion(residuals);
   const mad=Math.max(em,residualMad);
   const score=(input.current.value-anchor)/(SCALE*mad);
   const recentBase=personal({...input,lookbackDays:10});
   if(Math.abs(slope)*span>=3*scale && agreement>=0.7
      && residualMad<=2*em && Number.isFinite(score) && recentBase.status==="observed"){
    const direction=score>3.5?"above-baseline":score< -3.5?"below-baseline":"within-baseline";
    return Object.freeze({...recentBase,direction,center:anchor,mad,score,referenceWindowDays:10,
      change:prior.change,trend:Object.freeze({status:"observed-trend",slopePerDay:slope,
        agreement,anchorDay:recent.at(-1).day,referenceValue:anchor,residualMad,...support})});
   }
 }
 // A strong shift restricted to the latest four observed days is not
 // enough evidence to promote into a durable new reference.
 if(latest.length>=3 && before.length>=3 && clearGroup(latest) && !clearGroup(before))
   return uncertain("provisional-late-change");
 return fall("no-supported-trend");
}
