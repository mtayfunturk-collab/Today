import {observeContextualAssociation as assess} from "./contextual-association.mjs";
import {observeIntegratedAssociation as prior} from "./integrated-association.mjs";
const seeds=[29,83,151,271,419,619,811,1223,1693,2221,3253,4001];
const modes=["common-driver","retained-positive","retained-negative","unrelated","sparse-context","constant-context","collinear-context","direction-reversal","nonlinear-common-driver","irrelevant-observed-context"];
const day=i=>new Date(Date.UTC(2026,7,3+i)).toISOString().slice(0,10);
function rng(seed){let s=seed>>>0;return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296-.5;};}
function make(seed,mode){
 const r=rng(seed),a=[],b=[],c=[];let x=0,y=0,z=0;
 for(let i=0;i<80;i++){
  const u=r(),v=r(),w=r(),hidden=r();let dx,dy,dz=w;
  if(mode==="common-driver"){dx=3*w+.8*u;dy=3*w+.8*v;}
  else if(mode==="retained-positive"){dx=2*u+.6*w;dy=2*u+.6*w+.2*v;}
  else if(mode==="retained-negative"){dx=2*u+.6*w;dy=-2*u-.6*w+.2*v;}
  else if(mode==="unrelated"){dx=u;dy=v;}
  else if(mode==="collinear-context"){dx=w;dy=w+.02*v;}
  else if(mode==="direction-reversal"){dx=3*w+u;dy=3*w-u+.1*v;}
  else if(mode==="nonlinear-common-driver"){dx=4*w*w+.2*u;dy=4*w*w+.2*v;}
  else if(mode==="irrelevant-observed-context"){dx=3*hidden+.3*u;dy=3*hidden+.3*v;}
  else {dx=u+.2*w;dy=u+.2*w+.1*v;if(mode==="constant-context")dz=0;}
  x+=dx;y+=dy;z+=dz;
  a.push({day:day(i),value:x});b.push({day:day(i),value:y});c.push({day:day(i),value:mode==="sparse-context"&&i%2?null:z});
 }
 const expected=["common-driver","direction-reversal"].includes(mode)?"context-sensitive":mode.startsWith("retained")?"association-retained":["nonlinear-common-driver","irrelevant-observed-context"].includes(mode)?"stress-only":"abstain";
 return {id:seed+"-"+mode,mode,expected,input:{synthetic:true,asOf:day(80),lookbackDays:80,series:[{id:"a",domain:"core",history:a},{id:"b",domain:"health",history:b}],context:{id:"context_z",kind:"synthetic-numeric-context",history:c}}};
}
export const makeCases=()=>seeds.flatMap(s=>modes.map(m=>make(s,m)));
export function runContextBenchmark(){
 const rows=makeCases().map(c=>{const {context,...base}=c.input;const p=prior(base).pairs[0],v=assess(c.input);return {id:c.id,mode:c.mode,expected:c.expected,v04:p.status,v05:v.status,reason:v.reason??null,coefficients:v.coefficients??null,evidence:v.evidence??null};});
 const scored=rows.filter(r=>r.expected!=="stress-only");
 const count=rs=>({n:rs.length,matches:rs.filter(r=>r.v05===r.expected).length,retained:rs.filter(r=>r.v05==="association-retained").length,sensitive:rs.filter(r=>r.v05==="context-sensitive").length,abstain:rs.filter(r=>r.v05==="abstain").length,rawAssociation:rs.filter(r=>r.v04==="observed-association").length});
 return {suite:"context-v0.5-synthetic",scored:count(scored),byMode:Object.fromEntries(modes.map(m=>[m,count(rows.filter(r=>r.mode===m))])),rows};
}
