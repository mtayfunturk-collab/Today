/**
 * TD-II-01 experiment v0.2 — change-aware reference selection.
 * Pure numeric observation, no persistence, action, provider or production import.
 */
import {observePersonalBaseline as observe} from "./personal-baseline.mjs";
const DAY_MS=86400000;
const SCALE=1.4826;
const RECENT_DAYS=10;
const LONG_DAYS=30;
const MIN_RECENT=7;
const MIN_EARLIER=12;
const SHIFT_THRESHOLD=2.5;
const dayNum=day=>Date.parse(day+"T00:00:00.000Z")/DAY_MS;
function median(v) {
  const s=[...v].sort((a,b)=>a-b),m=Math.floor(s.length/2);
  return s.length%2?s[m]:(s[m-1]+s[m])/2;
}
function stats(values){
 const center=median(values);
 return {center,mad:median(values.map(v=>Math.abs(v-center)))};
}
/**
 * Compare disjoint portions of the previous 30 calendar days.
 * The recent calendar window needs 7 observed days; earlier 20-day
 * window needs 12. A reference shift is descriptive, never causal.
 * When support is insufficient or dispersion is degenerate, retain the
 * v0.1 result and mark change assessment as inconclusive.
 */
export function observeChangeAware(input){
 const baseline=observe(input);
 if(baseline.status!=="observed") return baseline;
 const fallback=change=>Object.freeze({...baseline,referenceWindowDays:baseline.evidence.lookbackDays,
   change:Object.freeze(change)});
 if(baseline.evidence.lookbackDays!==LONG_DAYS)
   return fallback({status:"inconclusive",reason:"unsupported-window"});
 const end=dayNum(input.current.day);
 const recentRows=[],earlierRows=[];
 for(const row of input.history){
   const t=dayNum(row.day);
   if(row.value===null||t<end-LONG_DAYS) continue;
   (t>=end-RECENT_DAYS?recentRows:earlierRows).push(row);
 }
 const support={recentObservedDays:recentRows.length,earlierObservedDays:earlierRows.length,
    recentEvidenceDays:Object.freeze(recentRows.map(r=>r.day).sort()),
    earlierEvidenceDays:Object.freeze(earlierRows.map(r=>r.day).sort())};
 const inconclusive=reason=>fallback({status:"inconclusive",reason,...support});
 if(recentRows.length<MIN_RECENT||earlierRows.length<MIN_EARLIER)
   return inconclusive("insufficient-window-support");
 const a=stats(earlierRows.map(r=>r.value)),b=stats(recentRows.map(r=>r.value));
 if(a.mad<=0||b.mad<=0) return inconclusive("zero-window-dispersion");
 const shift=(b.center-a.center)/(SCALE*Math.max(a.mad,b.mad));
 if(!Number.isFinite(shift)) return inconclusive("nonfinite-change");
 const change={status:Math.abs(shift)>SHIFT_THRESHOLD?"observed-shift":"no-clear-shift",
   score:shift,threshold:SHIFT_THRESHOLD,earlierCenter:a.center,recentCenter:b.center,...support};
 if(change.status!=="observed-shift") return fallback(change);
 const recent=observe({...input,lookbackDays:RECENT_DAYS});
 if(recent.status!=="observed") return inconclusive("recent-reference-unavailable");
 return Object.freeze({...recent,referenceWindowDays:RECENT_DAYS,
   change:Object.freeze(change)});
}
