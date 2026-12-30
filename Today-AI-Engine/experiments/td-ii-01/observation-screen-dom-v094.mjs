import {createDailyDemo,explainObservation} from './daily-demo-v095.mjs';
import {createObservationSession,scenarios,windows} from './observation-screen-v094.mjs';
const session=createObservationSession();
const daily=createDailyDemo();
const $=id=>document.getElementById(id);
const element=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;return node;};
for(const [key,label] of Object.entries(scenarios)){const option=element('option',label);option.value=key;$('scenario').append(option);}
for(const days of windows){const option=element('option',days+' gün');option.value=String(days);$('days').append(option);}
function render(view){
 $('baseline').checked=view.baseline;$('association').checked=view.association;$('scenario').value=view.scenario;$('days').value=String(view.days);$('run').disabled=!view.canRun;
 $('cards').replaceChildren();
 $('quiz-feedback').textContent='';
 $('quiz').hidden=!view.cards.some(c=>c.title==='Dönemsel ilişki'&&['Betimleyici ilişki','Keşif adayı'].includes(c.label));
 $('status').textContent=({disabled:'Gözlem kapalı. Bir örnek analiz seçebilirsin.',pending:'Seçim değişti. Yeni sonucu görmek için örneği incele.',ready:'Yalnız sentetik dönem: '+view.days+' gün.',rejected:'Örnek gözlem oluşturulamadı.'})[view.status];
 for(const card of view.cards){const item=document.createElement('article');item.append(element('h3',card.title),element('strong',card.label),element('p',card.detail));if(card.coverage)item.append(element('small',card.coverage));$('cards').append(item);}
}
for(const key of ['baseline','association'])$(key).addEventListener('change',()=>render(session.dispatch(key,$(key).checked)));
$('scenario').addEventListener('change',()=>render(session.dispatch('scenario',$('scenario').value)));
$('days').addEventListener('change',()=>render(session.dispatch('days',Number($('days').value))));
$('run').addEventListener('click',()=>render(session.dispatch('run')));
$('revoke').addEventListener('click',resetAll);
function renderDaily(view){
 $('daily-progress').textContent='Örnek gün '+view.day+' / 2 · '+view.count+' kayıt';
 $('daily-status').textContent=({recorded:'Örnek kayıt eklendi. İstersen geri alabilirsin.',empty:'Bugün kayıt bırakmak isteğe bağlı.','optional-return':'İlk örnek günü atladın. Bugün yeniden başlayabilirsin.'})[view.status];
 $('daily-record').disabled=view.recorded;$('daily-undo').disabled=!view.recorded;$('daily-next').disabled=!view.canAdvance;
}
function resetAll(){render(session.dispatch('revoke'));renderDaily(daily.dispatch('reset'));}
for(const [id,action] of [['daily-record','record'],['daily-undo','undo'],['daily-next','next']])$(id).addEventListener('click',()=>renderDaily(daily.dispatch(action)));
for(const [id,answer] of [['quiz-together','together'],['quiz-cause','cause']])$(id).addEventListener('click',()=>{
 if(!$('quiz').hidden)$('quiz-feedback').textContent=explainObservation(answer).text;
});
window.addEventListener('pagehide',resetAll);
window.addEventListener('pageshow',event=>{if(event.persisted)resetAll();});
render(session.view());renderDaily(daily.view());
