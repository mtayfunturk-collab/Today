import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bindTodayIIPreview} from '../../../modules/today-ii-preview-ui.mjs';
import * as engine from './observation-screen-v094.mjs';
const root=new URL('../../../',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8');
class Element{
 constructor(tag){this.tag=tag;this.listeners={};this.children=[];this.open=false;this.disabled=false;this.hidden=false;}
 addEventListener(name,fn){(this.listeners[name]??=[]).push(fn);}
 async emit(name,event={}){for(const fn of this.listeners[name]??[])await fn(event);}
 replaceChildren(...children){this.children=children;}
 append(...children){this.children.push(...children);}
 showModal(){this.open=true;}
 close(){this.open=false;void this.emit('close');}
}
function fixture(load){
 const names=['btnTodayIIPreview','todayIIPreview','todayIIStatus','todayIIControls','todayIICards','btnTodayIIRun','todayIIBaseline','todayIIAssociation','todayIIScenario','todayIIDays','btnTodayIIClose','btnTodayIIStop'];
 const el=Object.fromEntries(names.map(id=>[id,new Element(id)]));const win=new Element('window');
 bindTodayIIPreview({getElementById:id=>el[id],createElement:tag=>new Element(tag)},win,load);
 return {el,win};
}
test('home button opens only explicit synthetic analysis, close and reopen reset',async()=>{
 let calls=0;const {el}=fixture(async()=>{calls++;return engine;});assert.equal(calls,0);
 await el.btnTodayIIPreview.emit('click');assert.equal(calls,1);assert.equal(el.btnTodayIIRun.disabled,true);
 el.todayIIAssociation.checked=true;await el.todayIIAssociation.emit('change');assert.equal(el.todayIICards.children.length,0);
 await el.btnTodayIIRun.emit('click');assert.equal(el.todayIICards.children.length,1);
 await el.btnTodayIIClose.emit('click');assert.equal(el.todayIICards.children.length,0);
 await el.btnTodayIIPreview.emit('click');assert.equal(el.todayIIAssociation.checked,false);assert.equal(el.btnTodayIIRun.disabled,true);
});
test('late import cannot resurrect closed preview; no result after lifecycle reset',async()=>{
 let resolve;const pending=new Promise(ok=>{resolve=ok;});const {el,win}=fixture(()=>pending);
 const open=el.btnTodayIIPreview.emit('click');await el.btnTodayIIClose.emit('click');resolve(engine);await open;
 assert.equal(el.todayIIControls.hidden,true);assert.equal(el.todayIICards.children.length,0);
 await el.btnTodayIIPreview.emit('click');el.todayIIBaseline.checked=true;await el.todayIIBaseline.emit('change');await el.btnTodayIIRun.emit('click');
 await win.emit('pagehide');assert.equal(el.todayIIPreview.open,false);assert.equal(el.todayIICards.children.length,0);
});
test('failed import is contained and retry available',async()=>{
 let n=0;const {el}=fixture(async()=>{if(++n===1)throw Error('absent');return engine;});
 await el.btnTodayIIPreview.emit('click');assert.match(el.todayIIStatus.textContent,/açılamadı/);assert.equal(el.todayIIControls.hidden,true);
 await el.btnTodayIIClose.emit('click');await el.btnTodayIIPreview.emit('click');assert.equal(el.todayIIControls.hidden,false);
});
test('PWA brand and scope preserved, explicit shell dependencies and no user data calls',()=>{
 const html=read('index.html'),sw=read('sw.js'),manifest=JSON.parse(read('manifest.json')),ui=read('modules/today-ii-preview-ui.mjs');
 assert.match(html,/id="btnTodayIIPreview" type="button" disabled/);assert.match(html,/Yalnız örnek veriler kullanılır/);assert.match(html,/<title>Today II<\/title>/);
 assert.equal(manifest.name,'Today II');assert.equal(manifest.id,'./');assert.equal(manifest.start_url,'./index.html');assert.equal(manifest.scope,'./');
 assert.match(sw,/today-v2-foundation-114/);
 for(const f of ['modules/today-ii-preview-ui.mjs',...['observation-screen-v094','integration-preview-v093','trend-aware-baseline','calibration-v09','change-aware-baseline','personal-baseline','guarded-multiscale','hardened-association','integrated-association'].map(n=>'Today-AI-Engine/experiments/td-ii-01/'+n+'.mjs')])assert.ok(sw.includes('"./'+f+'"'),f);
 assert.doesNotMatch(ui,/localStorage|sessionStorage|indexedDB|fetch\(|TodayStorage|navigator\.permissions|innerHTML/);
});
test('native packaging admits only nine required research modules, not reports or test/server files',async()=>{
 const {isPackagedPath}=await import('../../../native/scripts/build-web.mjs');
 const prefix='Today-AI-Engine/experiments/td-ii-01/';
 for(const n of ['observation-screen-v094','integration-preview-v093','trend-aware-baseline','calibration-v09','change-aware-baseline','personal-baseline','guarded-multiscale','hardened-association','integrated-association'])assert.equal(isPackagedPath(prefix+n+'.mjs'),true);
 for(const n of ['founder-preview-server-v096.mjs','pwa-entry-v097.test.mjs','README.md','observation-screen-v094.html','daily-demo-v095.mjs'])assert.equal(isPackagedPath(prefix+n),false);
});
test('approved icon variants have exact PNG dimensions and same PWA identity',()=>{
 const manifest=JSON.parse(read('manifest.json'));
 assert.deepEqual(manifest.icons.map(i=>[i.src,i.sizes,i.purpose]),[
  ['./today-ii-icon-192.png','192x192','any'],['./today-ii-icon-512.png','512x512','any'],['./today-ii-icon-512.png','512x512','maskable']]);
 for(const [path,size] of [['today-ii-icon-192.png',192],['today-ii-icon-512.png',512],['apple-touch-icon-ii.png',180]]){
  const bytes=readFileSync(new URL(path,root));assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(bytes.readUInt32BE(16),size);assert.equal(bytes.readUInt32BE(20),size);assert.ok(read('sw.js').includes('"./'+path+'"'));
 }
 assert.match(read('index.html'),/rel="apple-touch-icon" href="\.\/apple-touch-icon-ii\.png"/);
 assert.equal(manifest.id,'./');assert.equal(manifest.start_url,'./index.html');assert.equal(manifest.scope,'./');
});
