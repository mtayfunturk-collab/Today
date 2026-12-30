/**
 * TD-II-01 synthetic benchmark v0.1 — design frozen before execution.
 * This is not a benchmark of existing Today production AI rules:
 * the comparator is a separately calibrated fixed numeric reference.
 */
import { observePersonalBaseline as observe } from "./personal-baseline.mjs";
const labels = ["within-baseline","above-baseline","below-baseline"];
const pattern = [-2,-1,0,1,2,-1,1,0];
const day = i => new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10);
const median = values => {
  const v=[...values].sort((a,b)=>a-b), m=Math.floor(v.length/2);
  return v.length%2?v[m]:(v[m-1]+v[m])/2;
};
const calibration = [-5,5,10,20,30].flatMap((center,i) =>
  Array.from({length:30},(_,j)=>center+pattern[(j+i)%pattern.length]*(1+i%2)));
const fixedCenter = median(calibration);
const fixedMad = median(calibration.map(x=>Math.abs(x-fixedCenter)));
const fixed = Object.freeze({center:fixedCenter,mad:fixedMad,threshold:3.5});
const profiles = [{center:0,spread:1},{center:10,spread:2},{center:20,spread:1},{center:40,spread:4}];
const modes = ["complete","intermittent-missing","recent-block-missing","historical-outliers","recent-shift","value-dependent-missing"];
function rowsFor(profile,index,mode) {
 const {center,spread}=profile;
 return Array.from({length:30},(_,i)=>{
   let value=center+pattern[(i+index)%pattern.length]*spread;
   if(mode==="intermittent-missing"&&i%4===0) value=null;
   if(mode==="recent-block-missing"&&i>=18) value=null;
   if(mode==="historical-outliers"&&i===1) value=center+100*spread;
   if(mode==="historical-outliers"&&i===8) value=center-100*spread;
   if(mode==="recent-shift"&&i>=20) value+=5*spread;
   if(mode==="value-dependent-missing"&&value<center) value=null;
   return {day:day(i),value};
 });
}
export function makeCases(){
 const cases=[];
 profiles.forEach((p,i)=>{
   for(const mode of modes) {
     for(const [j,offset] of [0,8,-8].entries()) {
       const center=p.center+(mode==="recent-shift"?5*p.spread:0);
       cases.push({id:`p${i+1}-${mode}-${j}`,mode,expected:labels[j],
         input:{history:rowsFor(p,i,mode),current:{day:day(30),value:center+offset*p.spread},lookbackDays:30}});
     }
   }
   const rows=rowsFor(p,i,"complete");
   const guardCases=[
     ["missing-current",rows,null],
     ["sparse-baseline",rows.slice(0,5),p.center],
     ["constant-baseline",rows.map(x=>({...x,value:p.center})),p.center]
   ];
   for(const [mode,history,value] of guardCases) cases.push({id:`p${i+1}-${mode}`,mode,expected:"abstain",input:{history,current:{day:day(30),value},lookbackDays:30}});
 });
 const rows=rowsFor(profiles[0],0,"complete");
 for(const [mode,history] of [["duplicate-day",[...rows,rows[0]]],["future-day",[...rows,{day:day(31),value:0}]]]){
   cases.push({id:mode,mode,expected:"invalid-input",input:{history,current:{day:day(30),value:0},lookbackDays:30}});
 }
 return cases;
}
function categorize(result) {return result.status==="observed"?result.direction:result.status;}
function fixedOutput(input,admitted){
 // Share the experiment's admission/abstention and data validity policy;
 // only the numeric reference changes. No adaptive score or center is reused.
 if(admitted.status!=="observed") return admitted.status;
 const score=(input.current.value-fixed.center)/(1.4826*fixed.mad);
 return score>fixed.threshold?"above-baseline":score<-fixed.threshold?"below-baseline":"within-baseline";
}
function summarize(results,key) {
 const directional=results.filter(r=>labels.includes(r.expected));
 const decided=directional.filter(r=>labels.includes(r[key]));
 const correctOnDecided=decided.filter(r=>r[key]===r.expected).length;
 return {
   total:results.length,
   exactMatches:results.filter(r=>r[key]===r.expected).length,
   directionalCases:directional.length,
   directionalCorrect:directional.filter(r=>r[key]===r.expected).length,
   directionalIncorrect:decided.length-correctOnDecided,
   directionalAbstained:directional.length-decided.length,
   guardedCorrect:results.filter(r=>!labels.includes(r.expected)&&r[key]===r.expected).length,
   guardedCases:results.length-directional.length
 };
}
export function runBenchmark(){
 const results=makeCases().map(c=>{
   const adaptive=observe(c.input);
   return {id:c.id,mode:c.mode,expected:c.expected,
     adaptive:categorize(adaptive),fixed:fixedOutput(c.input,adaptive)};
 });
 const modes=[...new Set(results.map(r=>r.mode))];
 return {suite:"td-ii-01-synthetic-numeric-v0.1",fixedReference:fixed,
   adaptive:summarize(results,"adaptive"),fixed:summarize(results,"fixed"),
   byMode:modes.map(mode=>{const group=results.filter(r=>r.mode===mode);return {mode,
     n:group.length,adaptive:group.filter(r=>r.adaptive===r.expected).length,fixed:group.filter(r=>r.fixed===r.expected).length};}),
   results};
}
