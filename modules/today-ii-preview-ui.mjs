/** Home-screen synthetic preview. Never reads Today stores or actual consent. */
export function bindTodayIIPreview(doc,win,load=()=>import('../Today-AI-Engine/experiments/td-ii-01/observation-screen-v094.mjs')){
 const $=id=>doc.getElementById(id);
 const opener=$('btnTodayIIPreview'),dialog=$('todayIIPreview');
 if(!opener||!dialog||typeof dialog.showModal!=='function')return;
 let session=null,generation=0;
 const status=$('todayIIStatus'),controls=$('todayIIControls'),cards=$('todayIICards'),run=$('btnTodayIIRun');
 const node=(tag,text)=>{const el=doc.createElement(tag);el.textContent=text;return el;};
 function render(view){
  $('todayIIBaseline').checked=view.baseline;$('todayIIAssociation').checked=view.association;
  $('todayIIScenario').value=view.scenario;$('todayIIDays').value=String(view.days);
  run.disabled=!view.canRun;
  status.textContent=({disabled:'Gözlem kapalı. Örnek analiz seçebilirsin.',pending:'Yeni sonucu görmek için örneği incele.',ready:'Yalnız örnek dönem: '+view.days+' gün.',rejected:'Örnek gözlem oluşturulamadı.'})[view.status];
  cards.replaceChildren();
  for(const card of view.cards){const article=doc.createElement('article');article.append(node('h3',card.title),node('strong',card.label),node('p',card.detail));if(card.coverage)article.append(node('small',card.coverage));cards.append(article);}
 }
 function reset(){
  generation++;if(session)session.dispatch('revoke');session=null;
  cards.replaceChildren();controls.hidden=true;run.disabled=true;
  $('todayIIBaseline').checked=false;$('todayIIAssociation').checked=false;
  status.textContent='Gözlem kapalı.';
 }
 async function open(){
  if(dialog.open)return;
  reset();const token=generation;
  dialog.showModal();status.textContent='Örnek gözlem hazırlanıyor…';
  try{
   const {createObservationSession,scenarios,windows}=await load();
   if(token!==generation||!dialog.open)return;
   session=createObservationSession();
   $('todayIIScenario').replaceChildren(...Object.entries(scenarios).map(([v,label])=>{const el=node('option',label);el.value=v;return el;}));
   $('todayIIDays').replaceChildren(...windows.map(v=>{const el=node('option',v+' gün');el.value=String(v);return el;}));
   controls.hidden=false;render(session.view());
  }catch{if(token===generation&&dialog.open){reset();status.textContent='Örnek gözlem açılamadı. Kapatıp yeniden deneyebilirsin.';}}
 }
 const apply=(action,value)=>{if(session&&dialog.open)render(session.dispatch(action,value));};
 const close=()=>{reset();if(dialog.open)dialog.close();};
 opener.addEventListener('click',open);$('btnTodayIIClose').addEventListener('click',close);
 dialog.addEventListener('close',()=>{if(!dialog.open)reset();});
 dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 for(const [id,action] of [['todayIIBaseline','baseline'],['todayIIAssociation','association']])$(id).addEventListener('change',()=>apply(action,$(id).checked));
 $('todayIIScenario').addEventListener('change',()=>apply('scenario',$('todayIIScenario').value));
 $('todayIIDays').addEventListener('change',()=>apply('days',Number($('todayIIDays').value)));
 run.addEventListener('click',()=>apply('run'));
 $('btnTodayIIStop').addEventListener('click',()=>apply('revoke'));
 win.addEventListener('pagehide',close);
 win.addEventListener('pageshow',e=>{if(e.persisted)close();});
 opener.disabled=false;
}
if(typeof document!=='undefined')bindTodayIIPreview(document,window);
