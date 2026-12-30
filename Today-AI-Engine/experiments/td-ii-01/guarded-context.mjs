/** Two predeclared context transforms, not a causal model.
 * Original linear analysis remains unchanged; quadratic check is sensitivity only.
 */
import {observeContextualAssociation} from "./contextual-association.mjs";
const DAY=86400000, day=d=>Date.parse(d+"T00:00:00Z")/DAY;
function squaredIncrementHistory(history){
 const sorted=[...history].sort((a,b)=>a.day.localeCompare(b.day));
 let prev=null, max=0;
 for(const r of sorted){if(r.value!==null&&prev&&day(r.day)-day(prev.day)===1)max=Math.max(max,Math.abs(r.value-prev.value));prev=r.value===null?null:r;}
 prev=null;let value=0;
 return sorted.map(r=>{
  if(r.value===null){prev=null;return {day:r.day,value:null};}
  if(prev&&day(r.day)-day(prev.day)===1&&max>0)value+=((r.value-prev.value)/max)**2;
  else value=0;
  prev=r;return {day:r.day,value};
 });
}
export function observeGuardedContext(input){
 const linear=observeContextualAssociation(input);
 if(linear.status==="invalid-input")return linear;
 const quadratic=observeContextualAssociation({...input,context:{...input.context,history:squaredIncrementHistory(input.context.history)}});
 if(quadratic.status==="invalid-input")return {status:"abstain",reason:"quadratic-check-invalid",linear};
 const sensitive=[linear,quadratic].some(r=>r.status==="context-sensitive"||r.reason==="context-collinearity");
 const retained=linear.status==="association-retained"&&quadratic.status==="association-retained"&&linear.direction===quadratic.direction;
 return {status:sensitive?"context-sensitivity-flag":retained?"retained-under-specified-checks":"abstain",
  linear,quadratic,limitation:"unmeasured-context-not-excluded-no-causal-attribution"};
}
