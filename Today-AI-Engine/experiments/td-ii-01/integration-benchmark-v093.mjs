import {runSyntheticIntegrationPreview as preview} from './integration-preview-v093.mjs';
const scenarios=['linked','opposite','independent','sparse','missing-current','outlier','duplicate','excluded-note'];
const modes=['allow','deny-all','revoked','wrong-purpose','external','deny-health','deny-core','wrong-health-class'];
const configs=[{baseline:false,association:false},{baseline:true,association:false},{baseline:false,association:true},{baseline:true,association:true}];
export function runIntegrationBenchmark(){
 const nominal=scenarios.flatMap(scenario=>Array.from({length:32},(_,replicate)=>{
  const x=preview({scenario,replicate,baseline:true,association:true});
  return {scenario,replicate,status:x.status,baseline:x.baseline?.status,baselineDirection:x.baseline?.direction,association:x.association?.status,associationDirection:x.association?.direction};
 }));
 const policy=modes.flatMap(consentMode=>[1,7,30,90].flatMap(days=>configs.map(c=>{
  const x=preview({consentMode,days,...c});
  const enabled=c.baseline||c.association;
  const blocked=['deny-all','revoked','wrong-purpose','external'].includes(consentMode)||(consentMode==='deny-health'&&c.baseline&&!c.association);
  const expected=!enabled?'disabled':blocked?'rejected':'preview';
  const shape=expected!=='preview'? !Object.hasOwn(x,'baseline')&&!Object.hasOwn(x,'association'):Object.hasOwn(x,'baseline')===c.baseline&&Object.hasOwn(x,'association')===c.association;
  const scoped=expected!=='preview'||((!c.association||((days!==90||['deny-health','deny-core','wrong-health-class'].includes(consentMode))?x.association?.status==='abstain':true))&&(!c.baseline||((days<30||['deny-health','wrong-health-class'].includes(consentMode))?x.baseline?.status==='abstain':true)));
  return {consentMode,days,...c,expected,actual:x.status,pass:x.status===expected&&shape&&scoped};
 })));
 const summary=scenarios.map(scenario=>{const rows=nominal.filter(x=>x.scenario===scenario);return {scenario,n:rows.length,observedBaseline:rows.filter(x=>x.baseline==='observed').length,aboveBaseline:rows.filter(x=>x.baselineDirection==='above-baseline').length,confirmedNegative:rows.filter(x=>x.association==='prior-confirmed'&&x.associationDirection==='negative').length,confirmedPositive:rows.filter(x=>x.association==='prior-confirmed'&&x.associationDirection==='positive').length,exploratory:rows.filter(x=>x.association==='exploratory-daily').length,associationAbstain:rows.filter(x=>x.association==='abstain').length};});
 return {summary,policy:{n:policy.length,pass:policy.filter(x=>x.pass).length,disabled:policy.filter(x=>x.actual==='disabled').length,rejected:policy.filter(x=>x.actual==='rejected').length,preview:policy.filter(x=>x.actual==='preview').length},nominal,policyRows:policy};
}
