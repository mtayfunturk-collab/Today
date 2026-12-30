/**
 * TD-II-01 v0.2 fixed-design synthetic holdout.
 * Profiles and noise schedule differ from v0.1. The v0.1 suite stays
 * separately labeled as regression, never called holdout.
 */
import {observePersonalBaseline as single} from "./personal-baseline.mjs";
import {observeChangeAware as dual} from "./change-aware-baseline.mjs";
import {makeCases as makeRegressionCases} from "./synthetic-benchmark.mjs";
const p=[{center:-40,spread:0.5},{center:3,spread:1.5},{center:17,spread:2.5},{center:52,spread:3},{center:102,spread:7}];
const noise=[-3,-1,1,0,2,-2,0,1,-1,3];
const day=i=>new Date(Date.UTC(2026,2,1+i)).toISOString().slice(0,10);
const modes=["stable","persistent-up","persistent-down","gradual-up","recent-single-outlier","short-up","recent-sparse-up","small-shift"];
const labels=["within-baseline","above-baseline","below-baseline"];
function shiftAt(mode,i){
 if(i<20) return 0;
 if(mode==="persistent-up"||mode==="recent-sparse-up") return 6;
 if(mode==="persistent-down") return -6;
 if(mode==="gradual-up") return (i-19)*0.6;
 if(mode==="short-up") return i>=26?6:0;
 if(mode==="small-shift") return 2;
 return 0;
}
function historyFor(profile,index,mode) {
 return Array.from({length:30},(_,i)=>{
   let value=profile.center+profile.spread*(noise[(i*3+index)%noise.length]+shiftAt(mode,i));
   if(mode==="recent-single-outlier"&&i===28) value=profile.center+profile.spread*100;
   if(mode==="recent-sparse-up"&&i>=20&&i!==24&&i!==29) value=null;
   return {day:day(i),value};
 });
}
export function makeHoldout(){
 const cases=[];
 p.forEach((profile,index)=>{
  for(const mode of modes) {
   const rows=historyFor(profile,index,mode);
   const center=profile.center+profile.spread*shiftAt(mode,29);
   [0,8,-8].forEach((offset,j)=>{
     cases.push({id:`h${index+1}-${mode}-${j}`,mode,expected:labels[j],
       input:{history:rows,current:{day:day(30),value:center+offset*profile.spread},lookbackDays:30}});
   });
  }
  const base=historyFor(profile,index,"stable");
  for(const [mode,history,value] of [
    ["missing-current",base,null],["sparse-history",base.slice(0,5),profile.center],
    ["constant-history",base.map(x=>({...x,value:profile.center})),profile.center]
  ]) cases.push({id:`h${index+1}-${mode}`,mode,expected:"abstain",
      input:{history,current:{day:day(30),value},lookbackDays:30}});
 });
 const rows=historyFor(p[0],0,"stable");
 for(const [mode,history] of [["duplicate-day",[...rows,rows[0]]],["future-day",[...rows,{day:day(31),value:5}]]])
   cases.push({id:mode,mode,expected:"invalid-input",input:{history,current:{day:day(30),value:5},lookbackDays:30}});
 return cases;
}
const label=r=>r.status==="observed"?r.direction:r.status;
function evaluate(cases){
 const results=cases.map(c=>{
  const a=single(c.input),b=dual(c.input);
  return {id:c.id,mode:c.mode,expected:c.expected,v01:label(a),v02:label(b),
    referenceWindowDays:b.referenceWindowDays??null,changeStatus:b.change?.status??null};
 });
 const summary=key=>{
  const direction=results.filter(c=>labels.includes(c.expected));
  const guards=results.filter(c=>!labels.includes(c.expected));
  return {n:results.length,matches:results.filter(c=>c[key]===c.expected).length,
    directionMatches:direction.filter(c=>c[key]===c.expected).length,directionCases:direction.length,
    directionAbstentions:direction.filter(c=>c[key]==="abstain").length,
    guardMatches:guards.filter(c=>c[key]===c.expected).length,guardCases:guards.length};
 };
 return {v01:summary("v01"),v02:summary("v02"),
   recentSelected:results.filter(c=>c.referenceWindowDays===10).length,
   byMode:[...new Set(results.map(c=>c.mode))].map(mode=>{
     const sub=results.filter(c=>c.mode===mode);
     return {mode,n:sub.length,v01:sub.filter(c=>c.v01===c.expected).length,v02:sub.filter(c=>c.v02===c.expected).length,
       recentSelected:sub.filter(c=>c.referenceWindowDays===10).length};
   }),results};
}
export function runChangeBenchmark(){
 return {suite:"td-ii-01-change-aware-v0.2",
   regression:evaluate(makeRegressionCases()),holdout:evaluate(makeHoldout())};
}
