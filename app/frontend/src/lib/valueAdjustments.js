// REQ-782 "Your adjustments": edits the rows of answers.adjustments. No maths here; the server adds and multiplies.

export const MAX_ADJUSTMENTS = 20;

const idNumber = (r) => Number(/^adj_(\d+)$/.exec(r.id)?.[1]) || 0;

export function addAdjustment(rows) {
  if (rows.length >= MAX_ADJUSTMENTS) return rows;
  const n = 1 + Math.max(0, ...rows.map(idNumber));
  return [...rows, { id: `adj_${n}`, name: '', how: 'pct', dir: 'up', value: 0, to: 'total', why: '' }];
}
export const ADJUSTMENT_STARTERS = [
  { key: 'economic', name: 'Economic impact' },
  { key: 'brand', name: 'Brand perception' },
  { key: 'external', name: 'External factor, for example a new ad campaign' },
];
export function addStarterAdjustment(rows, key) {
  const starter = ADJUSTMENT_STARTERS.find((x) => x.key === key);
  if (!starter || rows.some((r) => r.name === starter.name)) return rows;
  const added = addAdjustment(rows);
  return added === rows ? rows : added.map((r, i) => (i === added.length - 1 ? { ...r, name: starter.name } : r));
}
export const setAdjustment = (rows, id, patch) => rows.map((r) => (r.id === id ? { ...r, ...patch } : r));
export const removeAdjustment = (rows, id) => rows.filter((r) => r.id !== id);
