import {calibrateHighlightPreference as calibrate} from "./feedback-adaptation.mjs";
const day=i=>new Date(Date.UTC(2026,8,1+i)).toISOString().slice(0,10);
const seeds=[27,73,127,193,277,367,487,601,827,1163,1697,2003];
const modes=["stable-4","stable-4.5","changed-preference","all-useful","insufficient","one-wrong-rating","disabled","reset","expired","unpredictable"];
function rng(seed){let x=seed>>>0;return ()=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return x/4294967296;};}
function make(seed,mode){
 const r=rng(seed),feedback=[],target=mode==="stable-4"?4:4.5,metric="core_metric";
 // Distinct date phases: 24 old, 12 recent, 12 later evaluation observations.
 for(let i=0;i<36;i++){
  const d=i<24?i+5:i+16,score=[3.65,3.9,4.15,4.35,4.65,5.1][i%6]+(r()-.5)*.08;
  let threshold=target;
  if(mode==="changed-preference"&&i>=24)threshold=3.5;
  let rating=score>threshold?"useful":"not-useful";
  if(mode==="all-useful")rating="useful";
  if(mode==="one-wrong-rating"&&i===26)rating=rating==="useful"?"not-useful":"useful";
  if(mode==="unpredictable")rating=r()>.5?"useful":"not-useful";
  if(mode==="insufficient"&&i>=5)continue;
  feedback.push({day:day(mode==="expired"?d-70:d),metric,score,rating});
 }
 const expected=mode==="stable-4"||mode==="stable-4.5"?"adapted":"default";
 const input={synthetic:true,domain:"core",metric,asOf:day(60),mode:mode==="disabled"?"default":mode==="reset"?"reset":"adaptive",feedback};
 const later=Array.from({length:12},(_,i)=>{const score=[3.65,3.9,4.15,4.35,4.65,5.1][i%6]+(r()-.5)*.08;let useful=score>target;
  if(["changed-preference","all-useful"].includes(mode))useful=true;
  if(mode==="unpredictable")useful=r()>.5;
  return {day:day(60+i),score,useful};
 });
 return {id:seed+"-"+mode,mode,expected,input,later};
}
export const makeCases=()=>seeds.flatMap(s=>modes.map(m=>make(s,m)));
export function runFeedbackBenchmark(){
 const rows=makeCases().map(c=>{const a=calibrate(c.input);const count=threshold=>c.later.filter(x=>(x.score>threshold)===x.useful).length;return {id:c.id,mode:c.mode,expected:c.expected,status:a.status,threshold:a.threshold,reason:a.reason,evidence:a.evidence,fixedMatches:count(3.5),adaptiveMatches:count(a.threshold),evaluationN:c.later.length};});
 const count=rs=>({n:rs.length,decisionMatches:rs.filter(r=>r.status===r.expected).length,adapted:rs.filter(r=>r.status==="adapted").length,fixedMatches:rs.reduce((s,r)=>s+r.fixedMatches,0),adaptiveMatches:rs.reduce((s,r)=>s+r.adaptiveMatches,0),evaluationN:rs.reduce((s,r)=>s+r.evaluationN,0)});
 // Explicit non-identifiability stress: identical past evidence, different later labels.
 const stress=seeds.flatMap(seed=>["coherent-misleading-feedback","post-validation-preference-reversal"].map(mode=>{
  const c=make(seed,"stable-4.5"),a=calibrate(c.input);
  const n=c.later.length,fixed=c.later.filter(x=>x.score>3.5).length,adaptive=c.later.filter(x=>x.score>a.threshold).length;
  return {id:seed+"-"+mode,mode,threshold:a.threshold,evaluationN:n,fixedMatches:fixed,adaptiveMatches:adaptive};
 }));
 return {suite:"synthetic-feedback-v0.6",total:count(rows),stress:{n:stress.length,evaluationN:stress.reduce((s,r)=>s+r.evaluationN,0),fixedMatches:stress.reduce((s,r)=>s+r.fixedMatches,0),adaptiveMatches:stress.reduce((s,r)=>s+r.adaptiveMatches,0),rows:stress},byMode:Object.fromEntries(modes.map(m=>[m,count(rows.filter(r=>r.mode===m))])),rows};
}
