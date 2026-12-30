/** Node-only microbenchmark; not a mobile, battery or product acceptance test. */
import {performance} from "node:perf_hooks";
import {platform,arch,cpus} from "node:os";
import {observePersonalBaseline} from "./personal-baseline.mjs";
import {observeChangeAware} from "./change-aware-baseline.mjs";
import {observeTrendAware} from "./trend-aware-baseline.mjs";
import {observeIntegratedAssociation} from "./integrated-association.mjs";
import {observeContextualAssociation} from "./contextual-association.mjs";
import {calibrateHighlightPreference,observeWithFeedbackPreference} from "./feedback-adaptation.mjs";
import {makeCases as makeContext} from "./contextual-benchmark.mjs";
import {makeCases as makeFeedback} from "./feedback-benchmark.mjs";
import {makeFamilyCases} from "./whole-suite-benchmark.mjs";
const day=i=>new Date(Date.UTC(2025,0,1+i)).toISOString().slice(0,10);
const hist=Array.from({length:366},(_,i)=>({day:day(i),value:10+[-1,0,1,2,-2][i%5]+(i>=356?(i-355)*.7:0)}));
const base={history:hist,current:{day:day(366),value:18},lookbackDays:30};
const family=makeFamilyCases().find(c=>c.expectedPair!==null).input;
const maxFamily={...family,series:family.series.map((s,j)=>{const first=Date.parse(s.history[0].day+"T00:00:00Z");return {...s,history:[...Array.from({length:276},(_,i)=>({day:new Date(first-(276-i)*86400000).toISOString().slice(0,10),value:i%7+j})),...s.history]};})};
const context=makeContext().find(c=>c.mode==="retained-positive").input;
const feedback=makeFeedback().find(c=>c.mode==="stable-4.5").input;
const {asOf,...pref}=feedback;
const wrapper={...pref,baselineInput:{history:Array.from({length:30},(_,i)=>({day:new Date(Date.parse(asOf+"T00:00:00Z")-(30-i)*86400000).toISOString().slice(0,10),value:10+[-1,0,1][i%3]})),current:{day:asOf,value:16},lookbackDays:30}};
const cases=[
 ["personal-366rows",observePersonalBaseline,base],
 ["change-366rows",observeChangeAware,base],
 ["trend-366rows",observeTrendAware,base],
 ["association-6x90rows",observeIntegratedAssociation,family],
 ["association-6x366rows",observeIntegratedAssociation,maxFamily],
 ["context-3x80rows",observeContextualAssociation,context],
 ["feedback-36events",calibrateHighlightPreference,feedback],
 ["feedback-with-baseline",observeWithFeedbackPreference,wrapper]
];
const quantile=(xs,p)=>xs[Math.min(xs.length-1,Math.ceil(xs.length*p)-1)];
export function runPerformance({warmup=100,repetitions=600}={}){
 if(!Number.isInteger(warmup)||warmup<1||!Number.isInteger(repetitions)||repetitions<1)throw new Error("bad benchmark options");
 const rssBefore=process.memoryUsage().rss;
 const results=cases.map(([name,fn,input])=>{
  const first=fn(input);if(first.status==="invalid-input"||first.status==="abstain")throw new Error("unexpected fixture: "+name+" "+first.reason);
  for(let i=0;i<warmup;i++)fn(input);
  const intervals=[];
  for(let i=0;i<repetitions;i++){const t=performance.now();fn(input);intervals.push(performance.now()-t);}
  intervals.sort((a,b)=>a-b);
  return {name,repetitions,medianMs:quantile(intervals,.5),p95Ms:quantile(intervals,.95),maxMs:intervals.at(-1),
   inputBytes:Buffer.byteLength(JSON.stringify(input)),outputBytes:Buffer.byteLength(JSON.stringify(first)),status:first.status};
 });
 return {environment:{node:process.version,platform:platform(),arch:arch(),logicalCpuCount:cpus().length},warmup,repetitions,
  memory:{processRssBeforeBytes:rssBefore,processRssAfterBytes:process.memoryUsage().rss},results};
}
