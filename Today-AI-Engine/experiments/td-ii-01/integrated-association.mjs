/** TD-II-01 v0.4: isolated synthetic cross-domain association experiment.
 * Descriptive association of daily changes, not causality, diagnosis or forecast.
 * No production adapters, storage, network, time-of-day or permissions.
 */
const DAY=86400000;
const keys=(o,k)=>o!==null&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).sort().join(",")===k;
function dayNumber(d){
 if(typeof d!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(d))return null;
 const ms=Date.parse(d+"T00:00:00.000Z");
 return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===d?ms/DAY:null;
}
function ranks(xs){
 const order=xs.map((v,i)=>({v,i})).sort((a,b)=>a.v-b.v);
 const out=Array(xs.length);
 for(let i=0;i<order.length;){let j=i+1;while(j<order.length&&order[j].v===order[i].v)j++;
  for(let k=i;k<j;k++)out[order[k].i]=(i+j-1)/2;
  i=j;
 }
 return out;
}
export function rankCorrelation(xs,ys){
 if(xs.length!==ys.length||xs.length<2)return null;
 const a=ranks(xs), b=ranks(ys),mean=(a.length-1)/2;
 let cov=0,va=0,vb=0;
 for(let i=0;i<a.length;i++){const x=a[i]-mean,y=b[i]-mean;cov+=x*y;va+=x*x;vb+=y*y;}
 return va>0&&vb>0?Math.max(-1,Math.min(1,cov/Math.sqrt(va*vb))):null;
}
const invalid=reason=>({status:"invalid-input",reason});
const groups=new Set(["core","health"]);
const MIN_TOTAL=24,MIN_HALF=8,MIN_COVERAGE=.5,MIN_POOLED=.65,MIN_HALF_RHO=.5;
function pair(a,b,end,window){
 const left=[],right=[],all=[];
 const mid=end-Math.floor(window/2);
 for(let d=end-window+1;d<end;d++){
  if(!a.days.has(d)||!a.days.has(d-1)||!b.days.has(d)||!b.days.has(d-1))continue;
  const r=[a.days.get(d)-a.days.get(d-1),b.days.get(d)-b.days.get(d-1)];
  all.push(r);(d<mid?left:right).push(r);
 }
 const evidence={pairedChanges:all.length,possibleChanges:window-1,earlierChanges:left.length,recentChanges:right.length};
 const result={metrics:[a.id,b.id],domains:[a.domain,b.domain],evidence};
 const abstain=reason=>({...result,status:"abstain",reason});
 if(all.length<MIN_TOTAL||all.length/(window-1)<MIN_COVERAGE||left.length<MIN_HALF||right.length<MIN_HALF)
  return abstain("insufficient-aligned-support");
 const rho=rows=>rankCorrelation(rows.map(r=>r[0]),rows.map(r=>r[1]));
 const pooled=rho(all), earlier=rho(left),recent=rho(right);
 if([pooled,earlier,recent].some(v=>v===null))return abstain("constant-change-series");
 const coefficients={pooled,earlier,recent};
 if(Math.abs(pooled)<MIN_POOLED||Math.abs(earlier)<MIN_HALF_RHO||Math.abs(recent)<MIN_HALF_RHO
   ||Math.sign(pooled)!==Math.sign(earlier)||Math.sign(pooled)!==Math.sign(recent))
   return {...abstain("no-replicated-association"),coefficients};
 return {...result,status:"observed-association",direction:pooled>0?"positive":"negative",coefficients};
}
/** Request schema deliberately limited to synthetic, numeric Core/Health data.
 * A synthetic marker is not a permission mechanism: no runtime integration.
 */
export function observeIntegratedAssociation(input){
 if(!keys(input,"asOf,lookbackDays,series,synthetic")||input.synthetic!==true)return invalid("synthetic-request-required");
 const end=dayNumber(input.asOf),window=input.lookbackDays;
 if(end===null||!Number.isInteger(window)||window<30||window>90||!Array.isArray(input.series)||input.series.length<2||input.series.length>6)
  return invalid("unsupported-shape");
 const seenIds=new Set(),parsed=[];
 for(const s of input.series){
  if(!keys(s,"domain,history,id")||typeof s.id!=="string"||!/^[a-z][a-z0-9_-]{0,39}$/.test(s.id)||seenIds.has(s.id)
      ||!groups.has(s.domain)||!Array.isArray(s.history)||s.history.length>366)return invalid("invalid-series");
  seenIds.add(s.id);const seen=new Set(),days=new Map();
  for(const row of s.history){
   if(!keys(row,"day,value"))return invalid("invalid-history-row");
   const d=dayNumber(row.day);
   if(d===null||d>=end||seen.has(d))return invalid("invalid-history-day");
   seen.add(d);
   if(row.value!==null&&(typeof row.value!=="number"||!Number.isFinite(row.value)||Math.abs(row.value)>1e9))
    return invalid("invalid-history-value");
   if(d>=end-window&&row.value!==null)days.set(d,row.value);
  }
  parsed.push({id:s.id,domain:s.domain,days});
 }
 parsed.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 const pairs=[];
 for(let i=0;i<parsed.length;i++)for(let j=i+1;j<parsed.length;j++)
  if(parsed[i].domain!==parsed[j].domain)pairs.push(pair(parsed[i],parsed[j],end,window));
 if(!pairs.length)return invalid("no-cross-domain-pair");
 return {status:"evaluated",lookbackDays:window,pairs};
}
