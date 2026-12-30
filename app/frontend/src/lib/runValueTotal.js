// REQ-530: the one value total of a run. The header (RunHeader), the Executive summary and the value map all read it, so the Overview
// never shows three totals. It is what the server counted (valueTotals.run_value || valueTotals.run): estimates outside the usual range,
// shared pools of money and the run review's scale are already applied, which a plain sum of per-use-case amounts misses.
const COUNTED = ['calculated', 'estimated', 'measured'];

/** valueTotals -> { amount, currency, n } for the run's first currency, or null when the run has no counted value. */
export function runValueTotal(valueTotals) {
  const run = valueTotals?.run_value || valueTotals?.run;
  const row = (run?.totals || []).filter((t) => Number(t?.amount) > 0).reduce((best, t) => (best && Number(best.amount) >= Number(t.amount) ? best : t), null);
  if (!row) return null;
  const n = Object.values(valueTotals?.use_cases || {}).filter((e) => COUNTED.includes(e?.status) && e.currency === row.currency && e.counted !== false && Number(e.counted_amount ?? e.amount) > 0).length;
  return { amount: Number(row.amount), currency: row.currency, n };
}
