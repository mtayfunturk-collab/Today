/** Paired local comparison for v0.4/v0.7.1; not mobile acceptance. */
import {performance} from "node:perf_hooks";
import {platform,arch} from "node:os";
import {makeNewCases} from "./hardened-benchmark.mjs";
import {observeIntegratedAssociation as prior} from "./integrated-association.mjs";
import {observeHardenedAssociation as hardened} from "./hardened-association.mjs";
export function runHardenedPerformance(){
 const c=makeNewCases().find(c=>c.mode==="linked-positive").input;
 const fns=[prior,hardened],times=[[],[]],warmup=100,repetitions=400;
 for(let i=0;i<warmup;i++)for(const f of fns)f(c);
 for(let i=0;i<repetitions;i++)for(const j of i%2?[1,0]:[0,1]){
  const t=performance.now();fns[j](c);times[j].push(performance.now()-t);
 }
 const stats=xs=>{xs.sort((a,b)=>a-b);return {medianMs:xs[Math.ceil(xs.length*.5)-1],p95Ms:xs[Math.ceil(xs.length*.95)-1],maxMs:xs.at(-1)};};
 return {environment:{node:process.version,platform:platform(),arch:arch()},warmup,repetitions,input:"6 metrics x 90 dated rows",prior:stats(times[0]),hardened:stats(times[1])};
}
