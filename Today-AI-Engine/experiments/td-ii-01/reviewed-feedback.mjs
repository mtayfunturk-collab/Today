/** Synthetic Node-only review protocol, no persistence or real authorization.
 * Exact snapshot hash detects changes; not an authentication token.
 */
import {createHash} from "node:crypto";
import {calibrateHighlightPreference} from "./feedback-adaptation.mjs";
const DEFAULT=3.5;
const keys=(o,k)=>o!==null&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).sort().join(",")===k;
export function reviewFeedbackPreference(input){
 if(!keys(input,"approval,request"))return {status:"invalid-input",reason:"invalid-review-request"};
 const {request,approval}=input,r=calibrateHighlightPreference(request);
 if(r.status==="invalid-input")return r;
 if(r.status!=="adapted")return {status:"default",activeThreshold:DEFAULT,reason:r.reason};
 const snapshot={asOf:request.asOf,domain:request.domain,metric:request.metric,mode:request.mode,threshold:r.threshold,
  feedback:[...request.feedback].sort((a,b)=>a.day.localeCompare(b.day)).map(f=>[f.day,f.metric,f.rating,f.score])};
 const fingerprint=createHash("sha256").update(JSON.stringify(snapshot)).digest("hex");
 const proposal={asOf:request.asOf,metric:request.metric,threshold:r.threshold,fingerprint};
 const approved=keys(approval,"asOf,fingerprint,metric,threshold")&&Object.keys(proposal).every(k=>approval[k]===proposal[k]);
 if(!approved)return {status:"review-required",activeThreshold:DEFAULT,proposal};
 return {status:"approved-for-snapshot",activeThreshold:r.threshold,proposal,limitation:"synthetic-explicit-review-not-authentication"};
}
