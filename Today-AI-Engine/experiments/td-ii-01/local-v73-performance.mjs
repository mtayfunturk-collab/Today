import {performance} from "node:perf_hooks";
import {platform,arch} from "node:os";
import {newPairCases,newContextCases,newFeedbackCases} from "./independent-stress-v73.mjs";
import {observeHardenedAssociation} from "./hardened-association.mjs";
import {observeGuardedMultiscale} from "./guarded-multiscale.mjs";
import {observeContextualAssociation} from "./contextual-association.mjs";
import {observeGuardedContext} from "./guarded-context.mjs";
import {calibrateHighlightPreference} from "./feedback-adaptation.mjs";
import {reviewFeedbackPreference} from "./reviewed-feedback.mjs";
const pair=newPairCases().find(x=>x.mode==="slow-link").input,ctx=newContextCases().find(x=>x.mode==="quadratic-driver").input,feedback=newFeedbackCases().find(x=>x.mode==="stable").request;
const cases=[["pair",()=>observeHardenedAssociation(pair),()=>observeGuardedMultiscale(pair)],["context",()=>observeContextualAssociation(ctx),()=>observeGuardedContext(ctx)],["feedback",()=>calibrateHighlightPreference(feedback),()=>reviewFeedbackPreference({request:feedback,approval:null})]];
const stats=xs=>{xs.sort((a,b)=>a-b);return {medianMs:xs[Math.ceil(xs.length*.5)-1],p95Ms:xs[Math.ceil(xs.length*.95)-1],maxMs:xs.at(-1)};};
export function runV73Performance(){
 const warmup=100,repetitions=400;
 return {environment:{node:process.version,platform:platform(),arch:arch()},warmup,repetitions,results:cases.map(([name,a,b])=>{
  const fs=[a,b],times=[[],[]];for(let i=0;i<warmup;i++){a();b();}
  for(let i=0;i<repetitions;i++)for(const j of i%2?[1,0]:[0,1]){const t=performance.now();fs[j]();times[j].push(performance.now()-t);}
  return {name,previous:stats(times[0]),v72:stats(times[1])};
 })};
}
