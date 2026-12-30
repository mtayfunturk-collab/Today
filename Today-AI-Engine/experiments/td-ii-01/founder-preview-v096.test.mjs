import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildPreview} from './build-founder-preview-v096.mjs';
import {verifyPackage,startPreviewServer,allowedHost,RUNTIME_FILES,PACKAGE_FILES,ENTRY} from './founder-preview-server-v096.mjs';
const ref='a'.repeat(40);
async function fixture(fn){
 const dir=await mkdtemp(join(tmpdir(),'today-preview-')),output=join(dir,'preview');
 try{await buildPreview(output,ref);await fn(output);}
 finally{await rm(dir,{recursive:true,force:true});}
}
test('portable inventory is exact: 15 runtime files, two local helper files, manifest',async()=>{
 await fixture(async output=>{
  const {manifest,verified}=await verifyPackage(output);assert.equal(manifest.sourceRef,ref);assert.equal(verified.size,15);
  assert.equal(Object.keys(manifest.files).length,17);assert.equal(RUNTIME_FILES.length,15);
  assert.deepEqual(Object.keys(manifest.files).sort(),PACKAGE_FILES);
  await assert.rejects(buildPreview(output,ref),{code:'EEXIST'});
 });
});
test('modified runtime bytes and extra manifest paths fail closed',async()=>{
 await fixture(async output=>{
  await writeFile(join(output,ENTRY),'changed');
  await assert.rejects(verifyPackage(output),/Integrity mismatch/);
  await assert.rejects(startPreviewServer(output),/Integrity mismatch/);
 });
 await fixture(async output=>{
  const path=join(output,'manifest.json');const m=JSON.parse(await readFile(path,'utf8'));m.files['unexpected.txt']='a';
  await writeFile(path,JSON.stringify(m));await assert.rejects(verifyPackage(output),/inventory/);
 });
});
test('only loopback or explicitly assigned RFC1918 IPv4 is allowed',()=>{
 const interfaces={wifi:[{family:'IPv4',internal:false,address:'192.168.4.12'},{family:'IPv4',internal:false,address:'8.8.8.8'}]};
 assert.equal(allowedHost('127.0.0.1',interfaces),true);assert.equal(allowedHost('192.168.4.12',interfaces),true);
 for(const host of ['0.0.0.0','::','localhost','192.168.4.13','8.8.8.8','192.168.999.1','172.32.1.1'])assert.equal(allowedHost(host,interfaces),false);
});
test('loopback preview serves only scoped immutable runtime files and rejects writes',async()=>{
 await fixture(async output=>{
  const {server,url,scope}=await startPreviewServer(output);
  try{
   const host=new URL(url).origin;
   for(const file of RUNTIME_FILES){const res=await fetch(host+scope+file);assert.equal(res.status,200,file);assert.equal(res.headers.get('cache-control'),'no-store');assert.match(res.headers.get('content-security-policy'),/connect-src 'none'/);assert.deepEqual(Buffer.from(await res.arrayBuffer()),await readFile(join(output,file)));}
   for(const path of [ENTRY,scope+'manifest.json',scope+'README-TR.txt',scope+'preview-server.mjs',scope+'%2e%2e/manifest.json',scope+ENTRY+'?x=1',scope+'missing.mjs'])assert.equal((await fetch(host+'/'+path.replace(/^\//,''))).status,404,path);
   assert.equal((await fetch(url,{method:'POST',body:'test'})).status,404);
   const original=await(await fetch(url)).text();await writeFile(join(output,ENTRY),'changed post-verify');assert.equal(await(await fetch(url)).text(),original);
  }finally{await new Promise(ok=>server.close(ok));}
 });
});
