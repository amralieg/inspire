import { stakeShort } from './targetKpi.js';

export const VALUE_CHIP_LIMIT = 3;
const chipText = (chip) => stakeShort(chip.amount, chip);

export function valueChips(entries, limit = VALUE_CHIP_LIMIT) {
  const sums = new Map();
  for (const entry of Array.isArray(entries) ? entries : []) {
    const amount = Number(entry?.amount);
    const unit = String(entry?.unit ?? '').trim();
    const kind = String(entry?.kind ?? '').trim();
    if (!Number.isFinite(amount) || !unit) continue;
    const key = `${kind}\u0000${unit}`;
    sums.set(key, { kind, unit, amount: (sums.get(key)?.amount ?? 0) + amount });
  }
  const all = [...sums.values()]
    .sort((a, b) => b.amount - a.amount || a.unit.localeCompare(b.unit))
    .map((chip) => ({ ...chip, text: chipText(chip) }));
  return { shown: all.slice(0, limit), more: Math.max(0, all.length - limit) };
}

export function valueQuery(db, warehouseId, extra = {}) {
  return new URLSearchParams({ inspire_database: db, warehouse_id: warehouseId, ...extra }).toString();
}

// REQ-025: the run-level total at stake and saved across its MVPs, taken from the run totals the server already sums from the same per-use-case parts
// the cards show (backend/lib/inspireValue.js); nothing is recomputed here. null until at least one MVP has a measured value.
export function runMvpTotals(runValue) {
  const run = runValue?.run;
  const mvps = Number(run?.mvps_measured) || 0;
  if (!run || mvps < 1) return null;
  return { atStake: Array.isArray(run.at_stake) ? run.at_stake : [], saved: Array.isArray(run.saved) ? run.saved : [], mvps };
}
