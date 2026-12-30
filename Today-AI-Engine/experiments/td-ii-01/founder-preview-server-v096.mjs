/** Static, isolated, synthetic preview only. No production storage or APIs. */
import {createServer} from 'node:http';
import {createHash,randomBytes} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {networkInterfaces} from 'node:os';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const prefix='Today-AI-Engine/experiments/td-ii-01/';
export const ENTRY=prefix+'observation-screen-v094.html';
export const RUNTIME_FILES=Object.freeze([
 ...['observation-screen-v094.html','observation-screen-dom-v094.mjs','observation-screen-v094.mjs','daily-demo-v095.mjs','integration-preview-v093.mjs','trend-aware-baseline.mjs','calibration-v09.mjs','change-aware-baseline.mjs','personal-baseline.mjs','guarded-multiscale.mjs','hardened-association.mjs','integrated-association.mjs'].map(name=>prefix+name),
 ...['context-builder.mjs','data-usage-consent.mjs','multi-window-observer.mjs'].map(name=>'Today-AI-Engine/src/'+name)
].sort());
export const PACKAGE_FILES=Object.freeze([...RUNTIME_FILES,'preview-server.mjs','README-TR.txt'].sort());
export const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const validRef=ref=>typeof ref==='string'&&/^[a-f0-9]{40}$/.test(ref);
export async function verifyPackage(root){
 const manifest=JSON.parse(await readFile(join(root,'manifest.json'),'utf8'));
 if(manifest.version!=='0.9.6'||manifest.syntheticOnly!==true||!validRef(manifest.sourceRef)||!manifest.files||JSON.stringify(Object.keys(manifest.files).sort())!==JSON.stringify(PACKAGE_FILES))throw Error('Invalid package inventory');
 const verified=new Map();
 for(const file of PACKAGE_FILES){
  const bytes=await readFile(join(root,file));
  if(sha256(bytes)!==manifest.files[file])throw Error('Integrity mismatch: '+file);
  if(RUNTIME_FILES.includes(file))verified.set(file,bytes);
 }
 return {manifest,verified};
}
const privateIPv4=host=>{
 if(!/^(?:\d{1,3}\.){3}\d{1,3}$/.test(host))return false;
 const [a,b,c,d]=host.split('.').map(Number);
 return [a,b,c,d].every(v=>v<=255)&&(a===10||a===172&&b>=16&&b<=31||a===192&&b===168);
};
export function allowedHost(host,interfaces){
 if(host==='127.0.0.1')return true;
 if(!privateIPv4(host))return false;
 try{return Object.values(interfaces??networkInterfaces()).flat().some(i=>i?.family==='IPv4'&&!i.internal&&i.address===host);}
 catch{return false;}
}
export async function startPreviewServer(root,{host='127.0.0.1',port=0}={}){
 if(!allowedHost(host)||!Number.isInteger(port)||port<0||port>65535)throw Error('Use loopback or an explicitly selected private local IPv4 address');
 const {verified}=await verifyPackage(root);
 const token=randomBytes(16).toString('hex'),scope='/preview/'+token+'/';
 const server=createServer((req,res)=>{
  const raw=req.url??'';
  const file=raw.startsWith(scope)?raw.slice(scope.length):'';
  if(req.method!=='GET'||!verified.has(file)){res.writeHead(404,{'cache-control':'no-store'}).end();return;}
  const type=file.endsWith('.html')?'text/html; charset=utf-8':'text/javascript; charset=utf-8';
  res.writeHead(200,{'content-type':type,'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','content-security-policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors 'none'"});
  res.end(verified.get(file));
 });
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(port,host,ok);});
 return {server,url:'http://'+host+':'+server.address().port+scope+ENTRY,scope};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const args=process.argv.slice(2);
  if(args.length!==0&&!(args.length===2&&args[0]==='--lan'))throw Error('Usage: node preview-server.mjs [--lan PRIVATE_IPV4]');
  const {url}=await startPreviewServer(fileURLToPath(new URL('.',import.meta.url)),{host:args[1]??'127.0.0.1'});
  console.log('Today II — yalnız sentetik veri / synthetic only\n'+url+'\nDurdur: Ctrl+C. İnternete açmayın.');
 }catch(e){console.error(e.message);process.exitCode=1;}
}
