// REQ-813/814/815: the one place that knows which tier a use case is in: the bands of the wave chart (x = Inspire Score, y = value a year,
// feasibility when no use case has a value). Both axes are normalised over the run's use cases; three arcs centred on the bottom-left corner, radii in a geometric progression, cut four bands (the outermost, top-right, is Invest).
// Shared by the docgen chart and the App (filter, badge). `portfolio` and each use case are facts: { score, priority, feasibility, amount }.
export const TIERS = ['Investigate', 'Explore', 'Plan', 'Invest']; // innermost (bottom-left) to outermost (top-right)
export const TIER_PW = 2;
export const TIER_RATIO = 2;
export const TIER_RADII = [0.8 / TIER_RATIO ** 2, 0.8 / TIER_RATIO, 0.8];

export const tierArc = (r, n = 48) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * Math.PI / 2; return [r * Math.cos(t) ** (2 / TIER_PW), r * Math.sin(t) ** (2 / TIER_PW)]; });
export function tierBand(i, n = 48) {
  const last = TIER_RADII.length - 1;
  const outer = i <= last ? tierArc(TIER_RADII[i], n) : [...tierArc(TIER_RADII[last], n).slice(0, 1), [1, 0], [1, 1], [0, 1], ...tierArc(TIER_RADII[last], n).slice(-1)];
  const inner = i === 0 ? [[0, 0]] : tierArc(TIER_RADII[i - 1], n).reverse();
  return [...outer, ...inner];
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

// 0 Investigate .. 3 Invest, or null when the use case is not on the chart (no score).
export function tierIndexOf(f, portfolio) {
  const P = tierPlot(portfolio); const y = P.yOf(f);
  if (sc(f) === null || (!P.anyValue && y === null)) return null;
  const a = Math.max(0, P.nx(sc(f))); const b = y === null ? 0 : Math.max(0, P.ny(y));
  const d = (a ** TIER_PW + b ** TIER_PW) ** (1 / TIER_PW);
  return TIER_RADII.filter((r) => d >= r).length;
}

export function tierOf(useCase, portfolio) {
  const i = tierIndexOf(useCase, portfolio);
  return i === null ? null : TIERS[i];
}
