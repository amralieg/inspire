// REQ-813/814/815: the one place that knows which tier a use case is in: the bands of the wave chart (x = Inspire Score, y = value a year,
// feasibility when no use case has a value). Both axes are normalised over the run's use cases; three arcs centred on the top-right corner (high score, high value, as in a Forrester Wave), radii in a geometric progression, cut four bands (the innermost, top-right, is Invest; the outermost, reaching the bottom-left, is Investigate).
// Shared by the docgen chart and the App (filter, badge). `portfolio` and each use case are facts: { score, priority, feasibility, amount }.
export const TIERS = ['Investigate', 'Explore', 'Plan', 'Invest']; // outermost (bottom-left) to innermost (top-right)
export const TIER_PW = 2;
export const TIER_RATIO = 1.6;
export const TIER_RADII = [0.9 / TIER_RATIO ** 2, 0.9 / TIER_RATIO, 0.9];

const flip = (pts) => pts.map(([a, b]) => [1 - a, 1 - b]);
const rim = (r, n) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * Math.PI / 2; return [r * Math.cos(t) ** (2 / TIER_PW), r * Math.sin(t) ** (2 / TIER_PW)]; });
export const tierArc = (r, n = 48) => flip(rim(r, n));
export function tierBand(i, n = 48) {
  const k = TIERS.length - 1 - i; const last = TIER_RADII.length - 1;
  const outer = k <= last ? rim(TIER_RADII[k], n) : [...rim(TIER_RADII[last], n).slice(0, 1), [1, 0], [1, 1], [0, 1], ...rim(TIER_RADII[last], n).slice(-1)];
  const inner = k === 0 ? [[0, 0]] : rim(TIER_RADII[k - 1], n).reverse();
  return flip([...outer, ...inner]);
}

const sc = (f) => f.score ?? f.priority;
const cache = new WeakMap();

// The run's axes: the plotted points, the value-or-feasibility choice and the normalisers nx, ny (0..1).
export function tierPlot(portfolio) {
  if (cache.has(portfolio)) return cache.get(portfolio);
  const anyValue = portfolio.some((f) => sc(f) !== null && f.amount !== null);
  const yOf = (f) => (anyValue ? f.amount : f.feasibility);
  const pts = portfolio.filter((f) => sc(f) !== null).filter((f) => anyValue || yOf(f) !== null);
  const strip = pts.some((f) => yOf(f) === null);
  const xs = pts.map(sc); const ys = pts.map(yOf).filter((v) => v !== null); const padOf = (a, b) => Math.max(0.1, b - a) * 0.08;
  const [xa, xb] = [Math.min(...xs, Infinity), Math.max(...xs, -Infinity)]; const x0 = (Number.isFinite(xa) ? xa : 0) - padOf(xa, xb) - 0.2; const x1 = (Number.isFinite(xb) ? xb : 1) + padOf(xa, xb) + 0.2;
  const [ya, yb] = [anyValue ? 0 : Math.min(...ys, Infinity), Math.max(...ys, -Infinity)]; const y0 = Number.isFinite(ya) ? ya - (anyValue ? 0 : padOf(ya, yb) + 0.2) : 0; const y1 = (Number.isFinite(yb) ? yb : 1) + padOf(ya, yb) + (anyValue ? 0 : 0.2);
  const nx = (v) => (v - x0) / Math.max(1e-6, x1 - x0); const ny = (v) => (v - y0) / Math.max(1e-6, y1 - y0);
  const plot = { sc, yOf, anyValue, pts, strip, nx, ny };
  cache.set(portfolio, plot);
  return plot;
}

// 0 Investigate .. 3 Invest, by distance from the top-right corner, or null when the use case is not on the chart (no score).
export function tierIndexOf(f, portfolio) {
  const P = tierPlot(portfolio); const y = P.yOf(f);
  if (sc(f) === null || (!P.anyValue && y === null)) return null;
  const a = Math.min(1, Math.max(0, P.nx(sc(f)))); const b = y === null ? 0 : Math.min(1, Math.max(0, P.ny(y)));
  const d = ((1 - a) ** TIER_PW + (1 - b) ** TIER_PW) ** (1 / TIER_PW);
  return TIERS.length - 1 - TIER_RADII.filter((r) => d >= r).length;
}

export function tierOf(useCase, portfolio) {
  const i = tierIndexOf(useCase, portfolio);
  return i === null ? null : TIERS[i];
}
