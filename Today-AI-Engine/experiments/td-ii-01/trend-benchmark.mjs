import {observeChangeAware as dual} from "./change-aware-baseline.mjs";
import {observeTrendAware as trend} from "./trend-aware-baseline.mjs";
import {makeCases} from "./synthetic-benchmark.mjs";
import {makeHoldout} from "./change-benchmark.mjs";
const profiles=[[-33,.75],[-8,1.25],[7,2],[35,3.5],[90,5]];
const noise=[0,-1,2,1,-2,0,1,-1,0,1];
const day=i=>new Date(Date.UTC(2026,5,11+i)).toISOString().slice(0,10);
const modes=["stable","persistent-up","persistent-down","gradual-up","gradual-down","single-outlier","short-abrupt","sparse-recent"];
const labels=["within-baseline","above-baseline","below-baseline"];
function shift(mode,i){
 if(i<20)return 0;
 if(mode==="persistent-up")return 8;
 if(mode==="persistent-down")return -8;
 if(mode==="gradual-up")return (i-19)*1.3;
 if(mode==="gradual-down")return -(i-19)*1.3;
 if(mode==="short-abrupt")return i>=26?9:0;
 if(mode==="sparse-recent")return 12;
 return 0;
}
export function makeTrendCases(){
 const cases=[];
 profiles.forEach(([center,spread],k)=>{
  const historyFor=mode=>Array.from({length:30},(_,i)=>({day:day(i),value:mode==="sparse-recent"&&i>=20&&![22,27,29].includes(i)?null:center+spread*(noise[(i*3+k)%10]+shift(mode,i)+(mode==="single-outlier"&&i===29?100:0))}));
  for(const mode of modes){
   const history=historyFor(mode);const uncertain=["short-abrupt","sparse-recent"].includes(mode);
   [0,8,-8].forEach((offset,j)=>cases.push({id:`t${k+1}-${mode}-${j}`,mode,group:uncertain?"uncertainty":"direction",expected:uncertain?"abstain":labels[j],input:{history,current:{day:day(30),value:center+spread*(shift(mode,29)+offset)},lookbackDays:30}}));
  }
  const base=historyFor("stable");
  for(const [mode,history,value] of [["missing-current",base,null],["sparse-history",base.slice(0,5),center],["constant-history",base.map(r=>({...r,value:center})),center]])
   cases.push({id:`t${k+1}-${mode}`,mode,group:"guard",expected:"abstain",input:{history,current:{day:day(30),value},lookbackDays:30}});
 });
 const history=cases[0].input.history;
 for(const [mode,rows] of [["duplicate-day",[...history,history[0]]],["future-day",[...history,{day:day(31),value:5}]]])
  cases.push({id:mode,mode,group:"guard",expected:"invalid-input",input:{history:rows,current:{day:day(30),value:5},lookbackDays:30}});
 return cases;
}
const label=r=>r.status==="observed"?r.direction:r.status;
function evaluate(cases){
 const rows=cases.map(c=>{const a=dual(c.input),b=trend(c.input);return {id:c.id,mode:c.mode??c.scenario??"other",group:c.group??(labels.includes(c.expected)?"direction":"guard"),expected:c.expected,v02:label(a),v03:label(b),reason:b.reason??null,trendStatus:b.trend?.status??null};});
 function counts(sub){
  return {n:sub.length,v02:sub.filter(r=>r.v02===r.expected).length,v03:sub.filter(r=>r.v03===r.expected).length,v02Abstain:sub.filter(r=>r.v02==="abstain").length,v03Abstain:sub.filter(r=>r.v03==="abstain").length};
 }
 return {total:counts(rows),groups:Object.fromEntries([...new Set(rows.map(r=>r.group))].map(g=>[g,counts(rows.filter(r=>r.group===g))])),modes:Object.fromEntries([...new Set(rows.map(r=>r.mode))].map(m=>[m,counts(rows.filter(r=>r.mode===m))])),rows};
}
export function runTrendBenchmark(){
 return {suite:"td-ii-01-trend-aware-v0.3",regressionV01:evaluate(makeCases()),regressionV02:evaluate(makeHoldout()),newSynthetic:evaluate(makeTrendCases())};
}
