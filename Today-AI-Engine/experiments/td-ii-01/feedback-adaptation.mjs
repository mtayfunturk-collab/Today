/** TD-II-01 v0.6 — synthetic Core presentation preference only.
 * No medical thresholds, no modification of a baseline, no storage or actions.
 * Recompute from an explicit bounded feedback history; nothing is persisted.
 */
import {observeTrendAware} from "./trend-aware-baseline.mjs";
const DEFAULT=3.5, CANDIDATES=[4,4.5], DAY=86400000;
const keys=(o,k)=>o!==null&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).sort().join(",")===k;
function date(d){
 if(typeof d!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(d))return null;
 const ms=Date.parse(d+"T00:00:00.000Z");
 return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===d?ms/DAY:null;
}
const invalid=reason=>({status:"invalid-input",reason});
function count(rows,t){
 let correct=0,missedUseful=0;
 for(const r of rows){const highlight=r.score>t;if(highlight===(r.rating==="useful"))correct++;if(!highlight&&r.rating==="useful")missedUseful++;}
 return {correct,missedUseful};
}
const balanced=rows=>rows.filter(r=>r.rating==="useful").length>=3&&rows.filter(r=>r.rating==="not-useful").length>=3;
export function calibrateHighlightPreference(input){
 if(!keys(input,"asOf,domain,feedback,metric,mode,synthetic")||input.synthetic!==true)
  return invalid("synthetic-request-required");
 const {asOf,domain,feedback,metric,mode}=input,end=date(asOf);
 if(end===null||domain!=="core"||typeof metric!=="string"||!/^[a-z][a-z0-9_-]{0,39}$/.test(metric)||
  !["default","adaptive","reset"].includes(mode)||!Array.isArray(feedback)||feedback.length>90)
  return invalid("unsupported-shape");
 const seen=new Set(),rows=[];
 for(const r of feedback){
  if(!keys(r,"day,metric,rating,score")||r.metric!==metric||!["useful","not-useful"].includes(r.rating)
   ||typeof r.score!=="number"||!Number.isFinite(r.score)||r.score<=DEFAULT||r.score>1e12)
   return invalid("invalid-feedback");
  const d=date(r.day);
  if(d===null||d>=end||seen.has(d))return invalid("invalid-feedback-day");
  seen.add(d);
  if(d>=end-60)rows.push({...r,d});
 }
 const base=(reason,evidence={eligible:rows.length})=>({status:"default",threshold:DEFAULT,reason,evidence});
 if(mode!=="adaptive")return base(mode==="reset"?"explicit-reset":"adaptation-disabled");
 // Chronological split by fixed time, not by feedback count or candidate result.
 const train=rows.filter(r=>r.d<end-20),validation=rows.filter(r=>r.d>=end-20);
 const evidence={eligible:rows.length,training:train.length,validation:validation.length};
 if(train.length<12||validation.length<8||!balanced(train)||!balanced(validation))
  return base("insufficient-feedback-support",evidence);
 const baselineTrain=count(train,DEFAULT),baselineValidation=count(validation,DEFAULT);
 // Select solely on older data. Require two gains and no missed useful highlights.
 const eligible=CANDIDATES.map(threshold=>({threshold,...count(train,threshold)}))
  .filter(x=>x.correct-baselineTrain.correct>=2&&x.missedUseful===0)
  .sort((a,b)=>b.correct-a.correct||a.threshold-b.threshold);
 if(!eligible.length)return base("no-supported-candidate",evidence);
 const candidate=eligible[0],check=count(validation,candidate.threshold);
 // Do not tune candidates on the later holdout. If it fails, revert to default.
 if(check.correct-baselineValidation.correct<2||check.missedUseful!==0)
  return base("candidate-failed-recent-validation",evidence);
 return {status:"adapted",threshold:candidate.threshold,reason:"chronologically-validated-preference",
  evidence:{...evidence,trainingGain:candidate.correct-baselineTrain.correct,validationGain:check.correct-baselineValidation.correct}};
}
/** Only Core observational emphasis changes. Keep the complete prior baseline untouched.
 * No notification, alert, safety, diagnostic or user-facing wording is altered.
 */
export function observeWithFeedbackPreference(input){
 if(!keys(input,"baselineInput,domain,feedback,metric,mode,synthetic"))return invalid("unsupported-shape");
 const {baselineInput,domain,feedback,metric,mode,synthetic}=input;
 const preference=calibrateHighlightPreference({asOf:baselineInput?.current?.day,domain,feedback,metric,mode,synthetic});
 if(preference.status==="invalid-input")return preference;
 const observation=observeTrendAware(baselineInput);
 if(observation.status!=="observed")return {status:"evaluated",observation,preference,highlight:false};
 const highlight=observation.direction!=="within-baseline"&&Number.isFinite(observation.score)&&Math.abs(observation.score)>preference.threshold;
 return {status:"evaluated",observation,preference,highlight};
}
