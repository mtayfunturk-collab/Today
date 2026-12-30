/** Closed, synthetic fixture-only gateway. No external event/context input, no production import.
 * The fixture controls are NOT authentication or an actual user consent UI.
 */
import {buildTodayContext} from '../../src/context-builder.mjs';
import {observeMultiWindow} from '../../src/multi-window-observer.mjs';
import {observeTrendAware} from './trend-aware-baseline.mjs';
import {extractEvidence,reportAt} from './calibration-v09.mjs';
const SCENARIOS=['linked','opposite','independent','sparse','missing-current','outlier','duplicate','excluded-note'];
const MODES=['allow','deny-all','revoked','wrong-purpose','external','deny-health','deny-core','wrong-health-class'];
const date=i=>new Date(Date.UTC(2046,0,1+i)).toISOString().slice(0,10);
const PURPOSE='TD-II-01 synthetic integration preview';
const freeze=v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v)){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
const fail=reason=>freeze({status:'rejected',reason});
const keys=(o,k)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).every(x=>k.includes(x));
function rng(seed){let a=seed>>>0;return ()=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return (a+.5)/4294967296;};}
function fixture({scenario,days,baseline,association,consentMode,replicate}){
 const r=rng(456813+SCENARIOS.indexOf(scenario)*109921+replicate*77773),events=[];
 const event=(i,source,eventType,payload,suffix='')=>({schemaVersion:1,eventId:'synthetic-'+source+'-'+i+suffix,source,eventType,createdAt:date(i)+'T12:00:00Z',localDate:date(i),payload});
 const start=90-days;
 for(let i=start;i<90;i++){
  const c=r()<.5,other=r()<.5,noise=Math.round(r()*24)-12;
  let sleep=(scenario==='opposite'?(c?540:390):scenario==='independent'?(other?390:540):(c?390:540))+noise;
  if(scenario==='outlier')sleep=i===89?800:460+noise;
  if(scenario==='sparse'&&i%5!==0)continue;
  if(association)events.push(event(i,'today-core','daily-checkin',{choice:c?'C':'A',...(scenario==='excluded-note'?{note:'SYNTHETIC_NOTE_MUST_NOT_LEAK'}:{})}));
  if((baseline||association)&&!(scenario==='missing-current'&&i===89)){
   if(scenario==='duplicate'&&i===89)events.push({...event(i,'today-health','sleep-record',{durationMinutes:1},'-earlier'),createdAt:date(i)+'T08:00:00Z'});
   events.push(event(i,'today-health','sleep-record',{durationMinutes:sleep}));
  }
 }
 const core=association&&consentMode!=='deny-core',health=(baseline||association)&&consentMode!=='deny-health';
 const request={schemaVersion:1,requestId:'synthetic-v093-'+replicate,purpose:PURPOSE,requestedAt:date(90)+'T12:00:00Z',
  window:{startDate:date(start),endDate:date(89),maxEventsPerSource:366},events,
  consent:{schemaVersion:1,consentId:'synthetic-consent-v093',purpose:consentMode==='wrong-purpose'?'synthetic-other-purpose':PURPOSE,granted:consentMode!=='deny-all',grantedAt:'2045-12-01T00:00:00Z',revokedAt:consentMode==='revoked'?'2045-12-15T00:00:00Z':null,
   processing:{mode:'device-only',externalRecipient:consentMode==='external'?'synthetic-recipient':null,retention:'request-scoped'},
   permissions:{core:{allowed:core,dataClasses:core?['daily-choice']:[],includeFreeText:false},health:{allowed:health,dataClasses:health?[consentMode==='wrong-health-class'?'activity':'sleep']:[],includeFreeText:false},sky:{allowed:false,dataClasses:[],includeFreeText:false,role:'symbolic-context-only'}}}};
 return request;
}
const BOUNDARIES=freeze({syntheticOnly:true,productionEnabled:false,persistent:false,externalTransfer:false,diagnosis:false,causalityClaim:false,actionExecuted:false,notificationSent:false,skyUsed:false});
export function runSyntheticIntegrationPreview(options={}){
 // Only closed fixture controls. No incoming event, context, free text, or user identifier allowed.
 if(!keys(options,['scenario','days','baseline','association','consentMode','replicate']))return fail('fixture-controls-only');
 const {scenario='linked',days=90,baseline=false,association=false,consentMode='allow',replicate=0}=options;
 if(!SCENARIOS.includes(scenario)||![1,7,30,90].includes(days)||typeof baseline!=='boolean'||typeof association!=='boolean'||!MODES.includes(consentMode)||!Number.isInteger(replicate)||replicate<0||replicate>63)return fail('invalid-fixture-control');
 if(!baseline&&!association)return freeze({status:'disabled',boundaries:BOUNDARIES});
 const request=fixture({scenario,days,baseline,association,consentMode,replicate});
 const built=buildTodayContext(request);
 if(!built.ok)return fail('consent-or-context-rejected');
 const observed=observeMultiWindow({context:built.context,requestedAt:request.requestedAt});
 if(!observed.ok)return fail('existing-observer-rejected');
 const entries=id=>observed.report.observations.find(o=>o.metric===id)?.values??[];
 const sleep=entries('sleep'),core=entries('core'),last=request.window.endDate;
 const output={status:'preview',window:{start:request.window.startDate,end:last,days},boundaries:BOUNDARIES};
 if(baseline){
  if(!sleep.length)output.baseline={status:'abstain',reason:'no-eligible-sleep-records'};
  else if(days<30)output.baseline={status:'abstain',reason:'window-below-preview-minimum'};
  else {
   const x=observeTrendAware({history:sleep.filter(v=>v.localDate<last).map(v=>({day:v.localDate,value:v.value})),current:{day:last,value:sleep.find(v=>v.localDate===last)?.value??null},lookbackDays:30});
   output.baseline={status:x.status,reason:x.reason??null,direction:x.status==='observed'?x.direction:null,observedDays:x.evidence?.observedDays??0,asOf:last,scope:'descriptive-personal-reference-only'};
  }
 }
 if(association){
  if(!core.length||!sleep.length)output.association={status:'abstain',reason:'no-eligible-cross-domain-records'};
  else if(days!==90)output.association={status:'abstain',reason:'90-day-preview-required'};
  else {
   const result=reportAt(extractEvidence({synthetic:true,lookbackDays:90,asOf:date(90),series:[
    {id:'core-c',domain:'core',history:core.map(v=>({day:v.localDate,value:Number(v.value==='C')}))},
    {id:'sleep-minutes',domain:'health',history:sleep.map(v=>({day:v.localDate,value:v.value}))}]}),.30);
   if(result.status!=='evaluated')return fail('experimental-observer-rejected');
   const p=result.pairs[0];
   output.association={status:p.status,direction:p.direction,coreDays:core.length,sleepDays:sleep.length,scope:'period-only-measured-context-not-assessed'};
  }
 }
 return freeze(output);
}
