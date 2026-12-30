import {createObservationSession,scenarios,windows} from './observation-screen-v094.mjs';
const session=createObservationSession();
const $=id=>document.getElementById(id);
const element=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;return node;};
for(const [key,label] of Object.entries(scenarios)){const option=element('option',label);option.value=key;$('scenario').append(option);}
for(const days of windows){const option=element('option',days+' gün');option.value=String(days);$('days').append(option);}
function render(view){
 $('baseline').checked=view.baseline;$('association').checked=view.association;$('scenario').value=view.scenario;$('days').value=String(view.days);$('run').disabled=!view.canRun;
 $('cards').replaceChildren();
 $('status').textContent=({disabled:'Gözlem kapalı. Bir örnek analiz seçebilirsin.',pending:'Seçim değişti. Yeni sonucu görmek için örneği incele.',ready:'Yalnız sentetik dönem: '+view.days+' gün.',rejected:'Örnek gözlem oluşturulamadı.'})[view.status];
 for(const card of view.cards){const item=document.createElement('article');item.append(element('h3',card.title),element('strong',card.label),element('p',card.detail));if(card.coverage)item.append(element('small',card.coverage));$('cards').append(item);}
}
for(const key of ['baseline','association'])$(key).addEventListener('change',()=>render(session.dispatch(key,$(key).checked)));
$('scenario').addEventListener('change',()=>render(session.dispatch('scenario',$('scenario').value)));
$('days').addEventListener('change',()=>render(session.dispatch('days',Number($('days').value))));
$('run').addEventListener('click',()=>render(session.dispatch('run')));
$('revoke').addEventListener('click',()=>render(session.dispatch('revoke')));
window.addEventListener('pagehide',()=>render(session.dispatch('revoke')));
window.addEventListener('pageshow',event=>{if(event.persisted)render(session.dispatch('revoke'));});
render(session.view());
