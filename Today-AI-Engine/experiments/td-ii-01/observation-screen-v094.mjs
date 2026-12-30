/** Research-only presentation controller. No real user data, consent or storage. */
import {runSyntheticIntegrationPreview} from './integration-preview-v093.mjs';

export const scenarios=Object.freeze({linked:'Ters yönlü örnek',opposite:'Aynı yönlü örnek',independent:'Bağımsız örnek',sparse:'Seyrek kayıt', 'missing-current':'Son gün eksik',outlier:'Sıra dışı örnek'});
export const windows=Object.freeze([1,7,30,90]);
const freeze=v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v)){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
const initial=()=>({baseline:false,association:false,scenario:'linked',days:90,result:null});
const baselineDirections={'within-baseline':'Kişisel referans aralığında','above-baseline':'Kişisel referansın üzerinde','below-baseline':'Kişisel referansın altında'};
const reasons={'missing-current':'Son gün için uygun kayıt yok. Önceki gün kullanılmadı.','window-below-preview-minimum':'Bu deneyde kişisel referans için en az 30 günlük pencere gerekir.','no-eligible-sleep-records':'Uygun örnek uyku kaydı yok.'};
function cards(result){
 if(result?.status!=='preview')return [];
 const out=[], b=result.baseline,a=result.association;
 if(b)out.push({title:'Kişisel referans',label:b.status==='observed'&&Object.hasOwn(baselineDirections,b.direction)?baselineDirections[b.direction]:'Gözlem sunulamıyor',detail:b.status==='observed'&&Object.hasOwn(baselineDirections,b.direction)?'Örnek uyku kaydı, geçmiş kişisel referansla karşılaştırıldı.':Object.hasOwn(reasons,b.reason)?reasons[b.reason]:'Uygun ve yeterli örnek geçmiş bulunamadı.',coverage:Number.isInteger(b.observedDays)?'Referans kayıt günü: '+b.observedDays:null});
 if(a){
  const known=['prior-confirmed','exploratory-daily'].includes(a.status)&&['positive','negative'].includes(a.direction);
  out.push({title:'Dönemsel ilişki',label:known?(a.status==='prior-confirmed'?'Betimleyici ilişki':'Keşif adayı'):'Gözlem sunulamıyor',detail:known?(a.direction==='positive'?'Aynı':'Ters')+' yönlü birlikte değişim. Yalnız bu örnek dönem için; ortak etkenler incelenmedi.':result.window.days!==90?'İlişki deneyi 90 günlük pencere gerektirir.':'Bu örnek dönemde gösterilebilecek yeterli ilişki kanıtı yok.',coverage:Number.isInteger(a.coreDays)&&Number.isInteger(a.sleepDays)?'Core: '+a.coreDays+' / Uyku: '+a.sleepDays+' kayıt günü':null});
 }
 return out;
}
export function createObservationSession(){
 let state=initial();
 function view(){
  const active=state.baseline||state.association;
  return freeze({syntheticOnly:true,baseline:state.baseline,association:state.association,scenario:state.scenario,days:state.days,canRun:active,status:!active?'disabled':state.result?.status==='preview'?'ready':state.result?'rejected':'pending',cards:cards(state.result)});
 }
 function dispatch(action,value){
  switch(action){
   case 'baseline': case 'association':
    if(typeof value!=='boolean')throw new TypeError('Boolean fixture control required');
    state={...state,[action]:value,result:null};break;
   case 'scenario':
    if(typeof value!=='string'||!Object.hasOwn(scenarios,value))throw new TypeError('Unknown fixture');
    state={...state,scenario:value,result:null};break;
   case 'days':
    if(!windows.includes(value))throw new TypeError('Unknown window');
    state={...state,days:value,result:null};break;
   case 'run':
    state={...state,result:null};
    if(state.baseline||state.association){
     try{state.result=runSyntheticIntegrationPreview({baseline:state.baseline,association:state.association,scenario:state.scenario,days:state.days});}
     catch{state.result={status:'rejected'};}
    }
    break;
   case 'revoke':state=initial();break;
   default:throw new TypeError('Unknown fixture action');
  }
  return view();
 }
 return Object.freeze({view,dispatch});
}
