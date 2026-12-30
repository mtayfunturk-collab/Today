import {readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const dir=fileURLToPath(new URL('.',import.meta.url));
const required=[
 'association-benchmark.test.mjs',
 'calibration-v09.test.mjs',
 'change-aware-baseline.test.mjs',
 'change-benchmark.test.mjs',
 'context-replication-v091.test.mjs',
 'contextual-association.test.mjs',
 'daily-demo-v095.test.mjs',
 'feedback-adaptation.test.mjs',
 'founder-preview-v096.test.mjs',
 'guarded-v72.test.mjs',
 'hardened-association.test.mjs',
 'independent-stress-v73.test.mjs',
 'integrated-association.test.mjs',
 'integration-preview-v093.test.mjs',
 'lifecycle-v092.test.mjs',
 'local-performance.test.mjs',
 'observation-screen-v094.test.mjs',
 'personal-baseline.test.mjs',
 'pwa-entry-v097.test.mjs',
 'production-comparison.test.mjs',
 'synthetic-benchmark.test.mjs',
 'trend-aware-baseline.test.mjs',
 'trend-benchmark.test.mjs',
 'whole-suite-benchmark.test.mjs',
];
const files=readdirSync(dir,{withFileTypes:true}).filter(entry=>entry.isFile()&&entry.name.endsWith('.test.mjs')).map(entry=>entry.name).sort();
const missing=required.filter(name=>!files.includes(name));
if(missing.length){console.error('Missing required experiment test files:',missing.join(', '));process.exit(1);}
console.log('TD-II-01 experiment gate:',files.length,'test files');
const result=spawnSync(process.execPath,['--test',...files],{cwd:dir,stdio:'inherit'});
if(result.error)console.error(result.error);
process.exit(result.status??1);
