import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import fs from 'node:fs';
import vm from 'node:vm';
import { IDBFactory } from 'fake-indexeddb';
import { LS_KEYS, LS_KEYS_V2, LS_KEYS_V3, LS_KEYS_V4, LS_KEYS_V5, LOCAL_KEYS_V2, LOCAL_KEY_V3, LOCAL_KEY_V4, LOCAL_KEY_V5, FORMAT_V2, FORMAT_V3, FORMAT_V4, FORMAT_V5, STORES, captureSnapshot, createBackup, verifyBackupFile, readBackupForPreview, validateAreasPreferenceRaw, validateRadioFavoritesRaw, validateCollectionsRaw, validatePlansRaw, validatePlacesRaw } from '../modules/backup-export.mjs';

const context = { window: {} };
vm.runInNewContext(fs.readFileSync('modules/nutrition-contracts.js', 'utf8'), context);
const contracts = context.window.TodayNutritionContracts;
let pass = 0;
async function test(name, fn) { await fn(); pass++; console.log('PASS: ' + name); }
const core = JSON.stringify({schemaVersion:2,days:{'2026-11-12':{choice:'A',color:'pink',note:'Not;\n🙂'}},settings:{theme:'dark'},usage:{},migration:{}});
function fixture(values = {}) {
  const map = new Map(Object.entries(values)); let writes = 0;
  return {map, get writes(){return writes;}, get length(){return map.size;}, key:i=>[...map.keys()][i],
    getItem:k=>map.get(k) ?? null, setItem(){writes++;throw Error('write');}, removeItem(){writes++;throw Error('delete');}};
}
function options(storage, indexedDB) { return {storage,indexedDB,contracts,crypto:webcrypto,source:{appVersion:'2.23.3',origin:'https://synthetic.test',runtime:'web'}}; }
async function seedDB(factory) {
  await new Promise((resolve,reject)=>{const request=factory.open('today_nutrition',1);
    request.onupgradeneeded=()=>{for(const [name,keyPath] of Object.entries(STORES)) request.result.createObjectStore(name,{keyPath});};
    request.onerror=()=>reject(request.error);request.onsuccess=()=>{const db=request.result,tx=db.transaction(Object.keys(STORES),'readwrite');
      tx.objectStore('metadata').put({key:'database_state',storageSchemaVersion:1,contractVersion:1,createdAt:'2026-01-01'});
      tx.objectStore('migration_backups').put({id:'old',recordCount:0,records:[],storageSchemaVersion:1,contractVersion:1,status:'failed'});
      tx.oncomplete=()=>{db.close();resolve();};tx.onabort=()=>reject(tx.error);};});
}
await test('registry matches current 23 keys and three stores',()=>{assert.equal(LS_KEYS.length,23);assert.deepEqual(Object.keys(STORES),['records','metadata','migration_backups']);});
await test('absent Nutrition DB stays absent and Core raw bytes are preserved',async()=>{const store=fixture({today_store_v2:core});const snapshot=await captureSnapshot(options(store,new IDBFactory()));assert.equal(snapshot.localStorageEntries.length,23);assert.equal(snapshot.databases[0].present,false);assert.equal(snapshot.localStorageEntries[0].rawValue,core);assert.equal(store.writes,0);});
await test('populated Nutrition stores are captured without writes',async()=>{const db=new IDBFactory();await seedDB(db);const store=fixture({today_store_v2:core});const snapshot=await captureSnapshot(options(store,db));assert.deepEqual(snapshot.databases[0].stores.map(s=>s.name),Object.keys(STORES));assert.equal(snapshot.databases[0].stores.find(s=>s.name==='metadata').entries.length,1);assert.equal(store.writes,0);});
await test('encrypted file verifies without exposing note and preview does not restore',async()=>{const store=fixture({today_store_v2:core}),db=new IDBFactory(),capture=()=>captureSnapshot(options(store,db));const password='synthetic passphrase 123';const out=await createBackup({userConfirmed:true,password,confirmation:password,barrier:fn=>fn(),capture,crypto:webcrypto});assert(!out.file.includes('Not;'));assert(!out.file.includes('2026-11-12'));assert.deepEqual((await verifyBackupFile(out.file,password,{crypto:webcrypto})).ok,true);const opened=await readBackupForPreview(out.file,password,{crypto:webcrypto,contracts});assert.equal(opened.localStorageEntries[0].rawValue,core);assert.equal(out.restoreValidated,false);assert.equal(store.writes,0);});
await test('unknown Today key fails closed before export or write',async()=>{const store=fixture({today_store_v2:core,'today.new.key':'x'});await assert.rejects(captureSnapshot(options(store,new IDBFactory())),e=>e.code==='unregistered-data');assert.equal(store.writes,0);});
await test('future local keys stay outside the v1 archive until v2 is ready',async()=>{assert.equal(LOCAL_KEYS_V2.length,2);assert(LOCAL_KEYS_V2.every(key=>!LS_KEYS.includes(key)));const store=fixture({today_store_v2:core,[LOCAL_KEYS_V2[0]]:'{}'});await assert.rejects(captureSnapshot(options(store,new IDBFactory())),e=>e.code==='unregistered-data');assert.equal(store.writes,0);});
await test('areas preference accepts only four unique existing modules and distinct pin/hidden sets',()=>{const value={version:1,order:['core','health','sky','radio'],pinned:['radio'],hidden:['sky']};assert.deepEqual(validateAreasPreferenceRaw(JSON.stringify(value)),value);for(const invalid of [{...value,order:['core','health','sky','sky']},{...value,hidden:['radio']},{...value,order:['core','health','sky','future']},{...value,url:'https://example.test'}])assert.throws(()=>validateAreasPreferenceRaw(JSON.stringify(invalid)),e=>e.code==='invalid-source');assert.throws(()=>validateAreasPreferenceRaw('{"version":1,"version":1,"order":[],"pinned":[],"hidden":[]}'),e=>e.code==='invalid-source');});
await test('radio favorites accept only bounded metadata with unique IDs and no stream or AI fields',()=>{const item={id:'bdab03d6-201d-42f9-93c3-05820414d955',name:'Test Radio',countryCode:'TR',source:'radio-browser',addedAt:'2026-11-23T00:00:00.000Z'};assert.deepEqual(validateRadioFavoritesRaw(JSON.stringify({version:1,items:[item]})).items,[item]);for(const invalid of [{...item,streamUrl:'https://example.test/live'},{...item,addedAt:'not-a-date'},{...item,id:'invalid'},{...item,name:'  '},{...item,countryCode:'tr'}])assert.throws(()=>validateRadioFavoritesRaw(JSON.stringify({version:1,items:[invalid]})),e=>e.code==='invalid-source');assert.throws(()=>validateRadioFavoritesRaw(JSON.stringify({version:1,items:[item,item]})),e=>e.code==='invalid-source');});
await test('new local records reject excessive size, count and duplicate JSON fields',()=>{assert.throws(()=>validateAreasPreferenceRaw(' '.repeat(4097)),e=>e.code==='invalid-source');assert.throws(()=>validateRadioFavoritesRaw(JSON.stringify({version:1,items:Array(201).fill({})})),e=>e.code==='invalid-source');assert.throws(()=>validateRadioFavoritesRaw('{"version":1,"version":1,"items":[]}'),e=>e.code==='invalid-source');});
await test('v2 captures 25 named keys including two absent records without writing',async()=>{const store=fixture({today_store_v2:core});const snapshot=await captureSnapshot({...options(store,new IDBFactory()),version:2});assert.equal(snapshot.format,FORMAT_V2);assert.equal(snapshot.payloadVersion,2);assert.equal(snapshot.coverageRegistryVersion,2);assert.deepEqual(snapshot.localStorageEntries.map(e=>e.key),LS_KEYS_V2);assert(snapshot.localStorageEntries.slice(-2).every(e=>e.present===false&&e.rawValue===null));assert.equal(snapshot.manifest.length,26);assert.equal(store.writes,0);});
await test('v2 retains approved metadata and encrypts it with a versioned envelope',async()=>{const areas=JSON.stringify({version:1,order:['core','health','sky','radio'],pinned:['radio'],hidden:[]}),favorites=JSON.stringify({version:1,items:[{id:'bdab03d6-201d-42f9-93c3-05820414d955',name:'Test Radio',countryCode:'TR',source:'radio-browser',addedAt:'2026-11-23T00:00:00.000Z'}]});const store=fixture({today_store_v2:core,[LOCAL_KEYS_V2[0]]:areas,[LOCAL_KEYS_V2[1]]:favorites});const password='synthetic passphrase 123';const capture=()=>captureSnapshot({...options(store,new IDBFactory()),version:2});const out=await createBackup({userConfirmed:true,password,confirmation:password,barrier:fn=>fn(),capture,crypto:webcrypto});assert.equal(JSON.parse(out.file).envelopeVersion,2);assert(!out.file.includes('Test Radio'));assert.equal((await verifyBackupFile(out.file,password,{crypto:webcrypto})).sections,26);const opened=await readBackupForPreview(out.file,password,{crypto:webcrypto,contracts});assert.equal(opened.localStorageEntries.at(-2).rawValue,areas);assert.equal(opened.localStorageEntries.at(-1).rawValue,favorites);assert.equal(store.writes,0);});
await test('v2 fails closed on bad local records and unknown Today keys',async()=>{for(const seed of [{[LOCAL_KEYS_V2[0]]:'{"version":1,"order":[],"pinned":[],"hidden":[]}'},{[LOCAL_KEYS_V2[1]]:'{"version":1,"items":[{"id":"bad"}]}'},{'today.future.record':'{}'}]){const store=fixture({today_store_v2:core,...seed});await assert.rejects(captureSnapshot({...options(store,new IDBFactory()),version:2}),e=>['invalid-source','unregistered-data'].includes(e.code));assert.equal(store.writes,0);}});
await test('v2 envelope version and ciphertext are authenticated',async()=>{const store=fixture({today_store_v2:core}),password='synthetic passphrase 123',capture=()=>captureSnapshot({...options(store,new IDBFactory()),version:2});const out=await createBackup({userConfirmed:true,password,confirmation:password,barrier:fn=>fn(),capture,crypto:webcrypto});for(const change of [f=>{f.envelopeVersion=1;},f=>{f.format='today:full-backup:v1';},f=>{f.ciphertext='AAAA'+f.ciphertext.slice(4);}]){const file=JSON.parse(out.file);change(file);assert.equal((await verifyBackupFile(JSON.stringify(file),password,{crypto:webcrypto})).ok,false);}assert.equal((await verifyBackupFile(out.file,'wrong password',{crypto:webcrypto})).ok,false);});
await test('reserved Collections record validates the exact local contract without writing',()=>{const raw=JSON.stringify({version:1,boards:[{id:'b1',title:'Okuma',createdAt:'2026-11-23T10:00:00.000Z',updatedAt:'2026-11-23T10:00:00.000Z'}],items:[]});assert.equal(LOCAL_KEY_V3,'today.collections.v1');assert.equal(validateCollectionsRaw(raw).boards[0].title,'Okuma');for(const bad of ['{"version":1,"version":1,"boards":[],"items":[]}',JSON.stringify({version:1,boards:[],items:[{id:'i',boardId:'missing',title:'X',kind:'note',createdAt:'2026-11-23T10:00:00.000Z',updatedAt:'2026-11-23T10:00:00.000Z'}]}),' '.repeat(512*1024+1)])assert.throws(()=>validateCollectionsRaw(bad),e=>e.code==='invalid-source');});
await test('v1 and v2 exporters refuse a Collections key rather than making an incomplete file',async()=>{const store=fixture({today_store_v2:core,[LOCAL_KEY_V3]:JSON.stringify({version:1,boards:[],items:[]})});for(const version of [1,2])await assert.rejects(captureSnapshot({...options(store,new IDBFactory()),version}),e=>e.code==='unregistered-data');assert.equal(store.writes,0);});
await test('v3 captures the absent Collections key explicitly without changing v1 or v2 coverage',async()=>{const store=fixture({today_store_v2:core});const snapshot=await captureSnapshot({...options(store,new IDBFactory()),version:3});assert.equal(LS_KEYS_V3.length,26);assert.equal(snapshot.format,FORMAT_V3);assert.equal(snapshot.localStorageEntries.length,26);assert.deepEqual(snapshot.localStorageEntries.at(-1),{key:LOCAL_KEY_V3,present:false,rawValue:null});assert.equal(snapshot.manifest.length,27);assert.equal(store.writes,0);});
await test('v3 encrypts a valid Collections snapshot and reads the same raw bytes',async()=>{const raw=JSON.stringify({version:1,boards:[{id:'b1',title:'Okuma',createdAt:'2026-11-23T10:00:00.000Z',updatedAt:'2026-11-23T10:00:00.000Z'}],items:[]}),store=fixture({today_store_v2:core,[LOCAL_KEY_V3]:raw}),password='synthetic passphrase 123',capture=()=>captureSnapshot({...options(store,new IDBFactory()),version:3});const out=await createBackup({userConfirmed:true,password,confirmation:password,barrier:fn=>fn(),capture,crypto:webcrypto});assert.equal(JSON.parse(out.file).envelopeVersion,3);assert(!out.file.includes('Okuma'));assert.equal((await verifyBackupFile(out.file,password,{crypto:webcrypto})).sections,27);assert.equal((await readBackupForPreview(out.file,password,{crypto:webcrypto,contracts})).localStorageEntries.at(-1).rawValue,raw);assert.equal(store.writes,0);});
await test('v3 rejects malformed Collections data and an altered versioned envelope',async()=>{const store=fixture({today_store_v2:core,[LOCAL_KEY_V3]:'{"version":1,"boards":[],"items":[{"id":"orphan"}]}'});await assert.rejects(captureSnapshot({...options(store,new IDBFactory()),version:3}),e=>e.code==='invalid-source');const clean=fixture({today_store_v2:core}),password='synthetic passphrase 123',capture=()=>captureSnapshot({...options(clean,new IDBFactory()),version:3});const out=await createBackup({userConfirmed:true,password,confirmation:password,barrier:fn=>fn(),capture,crypto:webcrypto});for(const change of [f=>{f.envelopeVersion=2;},f=>{f.format=FORMAT_V2;},f=>{f.ciphertext='AAAA'+f.ciphertext.slice(4);}]){const file=JSON.parse(out.file);change(file);assert.equal((await verifyBackupFile(JSON.stringify(file),password,{crypto:webcrypto})).ok,false);}assert.equal(clean.writes,0);});
await test('v4 Planlar record validates exact local data and earlier archives reject the key',async()=>{
 const item={id:'p1',title:'Oku',state:'next',createdAt:'2026-11-23T10:00:00.000Z',updatedAt:'2026-11-23T10:00:00.000Z'};
 const raw=JSON.stringify({version:1,items:[item]});
 assert.equal(LOCAL_KEY_V4,'today.plans.v1');assert.equal(validatePlansRaw(raw).items[0].title,'Oku');
 for(const invalid of ['{"version":1,"version":1,"items":[]}',JSON.stringify({version:1,items:[{...item,notify:true}]}),' '.repeat(512*1024+1)])assert.throws(()=>validatePlansRaw(invalid),e=>e.code==='invalid-source');
 const store=fixture({today_store_v2:core,[LOCAL_KEY_V4]:raw});for(const version of [1,2,3])await assert.rejects(captureSnapshot({...options(store,new IDBFactory()),version}),e=>e.code==='unregistered-data');assert.equal(store.writes,0);
});
await test('v4 includes an absent Planlar key and leaves v1-v3 layouts unchanged',async()=>{
 const store=fixture({today_store_v2:core}),snapshot=await captureSnapshot({...options(store,new IDBFactory()),version:4});
 assert.equal(LS_KEYS_V4.length,27);assert.deepEqual(LS_KEYS_V4.slice(0,-1),LS_KEYS_V3);assert.equal(snapshot.format,FORMAT_V4);
 assert.deepEqual(snapshot.localStorageEntries.at(-1),{key:LOCAL_KEY_V4,present:false,rawValue:null});assert.equal(snapshot.manifest.length,28);assert.equal(store.writes,0);
});
await test('v4 encrypts Planlar bytes and rejects damaged headers or invalid records',async()=>{
 const raw=JSON.stringify({version:1,items:[{id:'p1',title:'Oku',state:'next',createdAt:'2026-11-23T10:00:00.000Z',updatedAt:'2026-11-23T10:00:00.000Z'}]});
 const store=fixture({today_store_v2:core,[LOCAL_KEY_V4]:raw}),password='synthetic passphrase 123',capture=()=>captureSnapshot({...options(store,new IDBFactory()),version:4});
 const out=await createBackup({userConfirmed:true,password,confirmation:password,barrier:fn=>fn(),capture,crypto:webcrypto});
 const envelope = JSON.parse(out.file);
 assert.deepEqual(Object.keys(envelope).sort(), ['ciphertext', 'crypto', 'envelopeVersion', 'format']);
 assert.equal(envelope.format, FORMAT_V4);
 assert.equal(envelope.envelopeVersion, 4);
 const {salt, iv} = envelope.crypto;
 assert.deepEqual(envelope.crypto, {kdf:'PBKDF2-SHA256', iterations:600000, salt, cipher:'AES-GCM-256', iv, tagLength:128});
 for (const encoded of [salt, iv, envelope.ciphertext]) {
   assert.equal(typeof encoded, 'string');
   assert.equal(Buffer.from(encoded, 'base64').toString('base64'), encoded);
 }
 assert.equal(Buffer.from(salt, 'base64').length, 16);
 assert.equal(Buffer.from(iv, 'base64').length, 12);
 assert.ok(Buffer.from(envelope.ciphertext, 'base64').length > 16);
 assert.ok(!out.file.includes('"title":"Oku"'));
 assert.ok(!out.file.includes(LOCAL_KEY_V4));
 assert.equal((await verifyBackupFile(out.file,password,{crypto:webcrypto})).sections,28);
 assert.equal((await verifyBackupFile(out.file,'wrong password',{crypto:webcrypto})).ok,false);
 const opened = await readBackupForPreview(out.file,password,{crypto:webcrypto,contracts});
 const plan = opened.localStorageEntries.at(-1);
 assert.equal(plan.key, LOCAL_KEY_V4);
 assert.deepEqual(Buffer.from(plan.rawValue, 'utf8'), Buffer.from(raw, 'utf8'));
 for(const change of [f=>{f.envelopeVersion=3;},f=>{f.format=FORMAT_V3;},f=>{f.ciphertext='AAAA'+f.ciphertext.slice(4);}]){const file=JSON.parse(out.file);change(file);assert.equal((await verifyBackupFile(JSON.stringify(file),password,{crypto:webcrypto})).ok,false);}
 const invalid=fixture({today_store_v2:core,[LOCAL_KEY_V4]:'{"version":1,"items":[{"id":"bad"}]}'});await assert.rejects(captureSnapshot({...options(invalid,new IDBFactory()),version:4}),e=>e.code==='invalid-source');
 assert.equal(store.writes,0);
});
await test('v5 Yerler validates bounded local data and rejects older incomplete archives',async()=>{
 const raw=JSON.stringify({version:1,items:[{id:'y1',name:'Müze',city:'İstanbul',state:'want',createdAt:'2026-11-24T10:00:00.000Z',updatedAt:'2026-11-24T10:00:00.000Z'}]});
 assert.equal(LOCAL_KEY_V5,'today.places.v1');assert.equal(validatePlacesRaw(raw).items[0].name,'Müze');
 for(const invalid of ['{"version":1,"items":[],"items":[]}',JSON.stringify({version:1,items:[{id:'bad'}]}),' '.repeat(512*1024+1)])assert.throws(()=>validatePlacesRaw(invalid),e=>e.code==='invalid-source');
 const store=fixture({today_store_v2:core,[LOCAL_KEY_V5]:raw});for(const version of [1,2,3,4])await assert.rejects(captureSnapshot({...options(store,new IDBFactory()),version}),e=>e.code==='unregistered-data');assert.equal(store.writes,0);
});
await test('v5 encrypts Yerler and preserves exact source bytes without writing',async()=>{
 const raw=JSON.stringify({version:1,items:[{id:'y1',name:'Müze',city:'İstanbul',url:'https://example.test/place',state:'want',createdAt:'2026-11-24T10:00:00.000Z',updatedAt:'2026-11-24T10:00:00.000Z'}]});
 const store=fixture({today_store_v2:core,[LOCAL_KEY_V5]:raw}),password='synthetic passphrase 123',capture=()=>captureSnapshot({...options(store,new IDBFactory()),version:5});
 const snapshot=await capture();assert.equal(LS_KEYS_V5.length,28);assert.deepEqual(LS_KEYS_V5.slice(0,-1),LS_KEYS_V4);assert.equal(snapshot.format,FORMAT_V5);assert.equal(snapshot.manifest.length,29);
 const out=await createBackup({userConfirmed:true,password,confirmation:password,barrier:fn=>fn(),capture,crypto:webcrypto});
 assert.equal(JSON.parse(out.file).envelopeVersion,5);assert(!out.file.includes('Müze'));assert.equal((await verifyBackupFile(out.file,password,{crypto:webcrypto})).sections,29);
 assert.equal((await readBackupForPreview(out.file,password,{crypto:webcrypto,contracts})).localStorageEntries.at(-1).rawValue,raw);
 const invalid=fixture({today_store_v2:core,[LOCAL_KEY_V5]:JSON.stringify({version:1,items:[{id:'y1',name:'Müze',city:'İstanbul',url:'javascript:alert(1)',state:'want',createdAt:'2026-11-24T10:00:00.000Z',updatedAt:'2026-11-24T10:00:00.000Z'}]})});
 await assert.rejects(captureSnapshot({...options(invalid,new IDBFactory()),version:5}),e=>e.code==='invalid-source');assert.equal(store.writes,0);
});
console.log(`Backup Export Port: ${pass}/23 başarılı`);
