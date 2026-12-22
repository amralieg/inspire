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

export const TOTAL_CAP = 20e6;
export const totalMoneyText = (unit, amount) => {
  const n = Number(amount);
  const text = valueChips([{ kind: 'money', unit: unit || 'USD', amount: Math.min(n, TOTAL_CAP) }]).shown[0]?.text || '';
  return n > TOTAL_CAP ? text.replace(/M$/, '+M') : text;
};
