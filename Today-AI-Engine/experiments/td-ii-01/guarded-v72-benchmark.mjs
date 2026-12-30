import {observeGuardedMultiscale as scale} from "./guarded-multiscale.mjs";
import {observeHardenedAssociation as hardened} from "./hardened-association.mjs";
import {makeNewCases} from "./hardened-benchmark.mjs";
import {makeFamilyCases} from "./whole-suite-benchmark.mjs";
import {makeCases as contextCases} from "./contextual-benchmark.mjs";
import {makeCases as feedbackCases} from "./feedback-benchmark.mjs";
import {observeGuardedContext as context} from "./guarded-context.mjs";
import {reviewFeedbackPreference as review} from "./reviewed-feedback.mjs";
export function runV72Benchmark(){
 const regression=makeFamilyCases().map(c=>({...c,expected:c.expectedPair?{pair:c.expectedPair,direction:"positive"}:null}));
 const count=(cases)=>cases.map(c=>{
  const a=hardened(c.input),b=scale(c.input);
  const pairs=r=>r.pairs.filter(p=>p.status==="observed-association").map(p=>p.metrics.join("|")+"|"+p.direction);
  return {id:c.id,mode:c.mode,expected:c.expected?c.expected.pair+"|"+c.expected.direction:null,stressOnly:c.stressOnly??false,
   prior:pairs(a),confirmed:pairs(b),exploratory:b.pairs.filter(p=>p.scale?.status==="exploratory-slow-pattern").map(p=>p.metrics.join("|")),
   coverageAbstentions:b.pairs.filter(p=>p.reason==="coverage-sensitivity").map(p=>p.metrics.join("|"))};
 });
 const summarize=rs=>({n:rs.length,priorReports:rs.reduce((n,r)=>n+r.prior.length,0),confirmed:rs.reduce((n,r)=>n+r.confirmed.length,0),exploratory:rs.reduce((n,r)=>n+r.exploratory.length,0),coverageAbstentions:rs.reduce((n,r)=>n+r.coverageAbstentions.length,0),expectedDetected:rs.filter(r=>r.expected&&r.confirmed.includes(r.expected)).length,falseConfirmed:rs.reduce((n,r)=>n+(r.stressOnly?0:r.confirmed.filter(p=>p!==r.expected).length),0)});
 const a=count(regression),b=count(makeNewCases());
 const ctx=contextCases().map(c=>{const r=context(c.input);return {id:c.id,mode:c.mode,linear:r.linear?.status,quadratic:r.quadratic?.status,guarded:r.status,quadraticReason:r.quadratic?.reason};});
 const feedback=feedbackCases().map(c=>{const first=review({request:c.input,approval:null});const accepted=review({request:c.input,approval:first.proposal??null});
  const stale=review({request:{...c.input,asOf:new Date(Date.parse(c.input.asOf+"T00:00:00Z")+86400000).toISOString().slice(0,10)},approval:first.proposal??null});
  const reset=review({request:{...c.input,mode:"reset"},approval:first.proposal??null});
  return {id:c.id,mode:c.mode,status:first.status,automaticThreshold:first.activeThreshold,approvedThreshold:accepted.activeThreshold,staleThreshold:stale.activeThreshold,resetThreshold:reset.activeThreshold};});
 // Same indistinguishable histories as v0.6 stress: review prevents automatic suppression,
 // but a human may still approve a misleading proposal.
 const feedbackStress=feedbackCases().filter(c=>c.mode==="stable-4.5").flatMap(c=>["coherent-misleading-feedback","post-validation-preference-reversal"].map(mode=>{
  const a=review({request:c.input,approval:null}),b=review({request:c.input,approval:a.proposal??null});
  return {id:c.id+"-"+mode,mode,n:c.later.length,unapprovedMatches:c.later.filter(x=>x.score>a.activeThreshold).length,approvedMatches:c.later.filter(x=>x.score>b.activeThreshold).length};
 }));
 return {scale:{regression:summarize(a),newScored:summarize(b.filter(x=>!x.stressOnly)),byMode:Object.fromEntries([...new Set(b.map(r=>r.mode))].map(m=>{const s=summarize(b.filter(r=>r.mode===m));if(b.find(r=>r.mode===m).stressOnly)delete s.falseConfirmed;return [m,s];})),rows:[...a,...b]},
  context:{byMode:Object.fromEntries([...new Set(ctx.map(r=>r.mode))].map(m=>[m,Object.fromEntries(["context-sensitivity-flag","retained-under-specified-checks","abstain"].map(s=>[s,ctx.filter(r=>r.mode===m&&r.guarded===s).length]))])),rows:ctx},
  feedback:{n:feedback.length,proposals:feedback.filter(r=>r.status==="review-required").length,automaticChanges:feedback.filter(r=>r.automaticThreshold!==3.5).length,approvedChanges:feedback.filter(r=>r.approvedThreshold!==3.5).length,staleChanges:feedback.filter(r=>r.staleThreshold!==3.5).length,resetChanges:feedback.filter(r=>r.resetThreshold!==3.5).length,stress:{n:feedbackStress.length,labels:feedbackStress.reduce((n,r)=>n+r.n,0),unapprovedMatches:feedbackStress.reduce((n,r)=>n+r.unapprovedMatches,0),approvedMatches:feedbackStress.reduce((n,r)=>n+r.approvedMatches,0),rows:feedbackStress},rows:feedback}};
}
