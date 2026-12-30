/**
 * TD-II-01 experiment — robust, request-only personal baseline.
 * Generic numeric observations; no diagnosis, forecast, storage or network.
 * Not imported by the production engine.
 */
const DAY_MS = 86_400_000;
const SCALE = 1.4826;
const MIN_SAMPLE = 7;
const MIN_COVERAGE = 0.25;
const OUTLIER_THRESHOLD = 3.5;
const MAX_ABS_VALUE = 1e9;
const MAX_ROWS = 366;

function dayNumber(day) {
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const ms = Date.parse(day + "T00:00:00.000Z");
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === day
    ? ms / DAY_MS : null;
}
function validValue(value) {
  return value === null || (typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= MAX_ABS_VALUE);
}
function rowValid(row) {
  return row !== null && typeof row === "object" && !Array.isArray(row)
    && Object.keys(row).sort().join(",") === "day,value"
    && dayNumber(row.day) !== null && validValue(row.value);
}
function median(values) {
  const sorted = [...values].sort((a,b) => a-b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid-1] + sorted[mid]) / 2;
}
function invalid(reason) {
  return Object.freeze({ status: "invalid-input", reason });
}

/**
 * Baseline only uses distinct observed calendar days before current.day.
 * Missing observations are not imputed. The result is descriptive, not
 * a probability, a health score or a recommendation.
 */
export function observePersonalBaseline(input = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return invalid("unsupported-shape");
  const { history, current, lookbackDays = 30 } = input;
  if (!Array.isArray(history) || history.length > MAX_ROWS
      || !rowValid(current) || !Number.isInteger(lookbackDays)
      || lookbackDays < 7 || lookbackDays > 90) return invalid("unsupported-shape");
  const currentDay = dayNumber(current.day);
  const observed = [];
  const evidenceDays = [];
  const seen = new Set();
  for (const row of history) {
    if (!rowValid(row)) return invalid("invalid-history-row");
    const day = dayNumber(row.day);
    if (day >= currentDay) return invalid("nonhistorical-observation");
    if (seen.has(day)) return invalid("duplicate-day");
    seen.add(day);
    if (day >= currentDay - lookbackDays && row.value !== null) {
      observed.push(row.value);
      evidenceDays.push(row.day);
    }
  }
  const evidence = Object.freeze({
    lookbackDays, observedDays: observed.length,
    missingDays: lookbackDays - observed.length,
    coverage: observed.length / lookbackDays,
    evidenceDays: Object.freeze(evidenceDays.sort())
  });
  const abstain = reason => Object.freeze({status:"abstain",reason,evidence});
  if (current.value === null) return abstain("missing-current");
  if (observed.length < MIN_SAMPLE || evidence.coverage < MIN_COVERAGE)
    return abstain("insufficient-baseline");
  const center = median(observed);
  const mad = median(observed.map(value => Math.abs(value - center)));
  if (mad === 0) return abstain("zero-baseline-dispersion");
  const score = (current.value - center) / (SCALE * mad);
  if (!Number.isFinite(score)) return abstain("nonfinite-score");
  const direction = score > OUTLIER_THRESHOLD ? "above-baseline"
    : score < -OUTLIER_THRESHOLD ? "below-baseline" : "within-baseline";
  return Object.freeze({
    status:"observed", direction, center, mad, score,
    threshold:OUTLIER_THRESHOLD, currentDay:current.day, evidence
  });
}
