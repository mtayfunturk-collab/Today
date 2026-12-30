import {observeIntegratedAssociation as assess,rankCorrelation} from "./integrated-association.mjs";
const day=i=>new Date(Date.UTC(2026,5,1+i)).toISOString().slice(0,10);
const modes=["positive","negative","shared-trend","independent","reversal","sparse","constant","single-spike","lagged"];
const seeds=[91,137,233,359,503,743,907,1009,1423,2017,2591,3001];
function rng(seed){let x=seed>>>0;return ()=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return x/4294967296-.5;};}
function caseFor(seed,mode){
 const rand=rng(seed),a=[],b=[];let x=0,y=0,prev=0;
 for(let i=0;i<60;i++){
  const u=rand(),v=rand();x+=u;
  if(mode==="positive")y+=u+.2*v;
  else if(mode==="negative")y+=-u+.2*v;
  else if(mode==="reversal")y+=(i<30?u:-u);
  else if(mode==="lagged")y+=prev;
  else y+=v;
  prev=u;
  let av=x,bv=y;
  if(mode==="shared-trend"){av+=i*3;bv+=i*2;}
  if(mode==="constant")bv=10;
  if(mode==="single-spike"&&i===40){av+=100;bv+=100;}
  a.push({day:day(i),value:mode==="sparse"&&i%2?null:av});
  b.push({day:day(i),value:bv});
 }
 return {id:seed+"-"+mode,mode,expected:mode==="positive"||mode==="negative"?mode:"abstain",input:{synthetic:true,asOf:day(60),lookbackDays:60,series:[{id:"a",domain:"core",history:a},{id:"b",domain:"health",history:b}]}};
}
export const makeCases=()=>seeds.flatMap(s=>modes.map(m=>caseFor(s,m)));
function control(input){
 const [a,b]=input.series,byDay=new Map(b.history.filter(r=>r.value!==null).map(r=>[r.day,r.value]));
 const aligned=a.history.filter(r=>r.value!==null&&byDay.has(r.day));
 if(aligned.length<24)return "abstain";
 const rho=rankCorrelation(aligned.map(r=>r.value),aligned.map(r=>byDay.get(r.day)));
 return rho!==null&&Math.abs(rho)>=.65?(rho>0?"positive":"negative"):"abstain";
}
export function runAssociationBenchmark(){
 const rows=makeCases().map(c=>{const p=assess(c.input).pairs[0];return {id:c.id,mode:c.mode,expected:c.expected,control:control(c.input),v04:p.direction??"abstain",reason:p.reason??null,evidence:p.evidence,coefficients:p.coefficients??null};});
 const counts=r=>({n:r.length,control:r.filter(x=>x.control===x.expected).length,v04:r.filter(x=>x.v04===x.expected).length,controlFalseAssociations:r.filter(x=>x.expected==="abstain"&&x.control!=="abstain").length,v04FalseAssociations:r.filter(x=>x.expected==="abstain"&&x.v04!=="abstain").length});
 return {suite:"fixed synthetic v0.4",total:counts(rows),byMode:Object.fromEntries(modes.map(m=>[m,counts(rows.filter(r=>r.mode===m))])),rows};
}
