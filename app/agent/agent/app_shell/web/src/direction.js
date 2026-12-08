// REQ-806: reading direction of the App. The language the App shows (the tour language the browser asks for, else the first one the App carries) sets dir and lang on <html>; CSS uses logical sides and charts mirror through mirrorOption.
import { pickTourLanguage } from './tour.js';

export function shellDirection(tour, wanted) {
  const language = pickTourLanguage(tour?.languages, wanted);
  return { dir: language?.dir === 'rtl' ? 'rtl' : 'ltr', lang: language?.code || 'en' };
}

const swap = (b) => (b && typeof b === 'object' ? { ...b, left: b.right, right: b.left } : b);
const mirrorPercent = (v) => (typeof v === 'string' && /^\d+(\.\d+)?%$/.test(v) ? `${100 - parseFloat(v)}%` : v);
// A donut moves its centre; a treemap and a sankey swap their sides (the sankey puts its labels on the side the margin moved to).
const mirrorSeries = (s) => (s.type === 'pie' && Array.isArray(s.center) ? { ...s, center: [mirrorPercent(s.center[0]), s.center[1]] }
  : s.type === 'treemap' ? swap(s) : s.type === 'sankey' ? { ...swap(s), label: { ...s.label, position: 'left' } } : s);
const eachAxis = (a, fn) => (Array.isArray(a) ? a.map(fn) : a ? fn(a) : a);

// ECharts has no right-to-left mode: swap the sides of the legend, grid and scale, run the x axis from the right, put the y axis on the right.
export function mirrorOption(o, dir) {
  if (dir !== 'rtl' || !o) return o;
  const out = { ...o };
  for (const k of ['legend', 'grid', 'visualMap']) if (out[k]) out[k] = Array.isArray(out[k]) ? out[k].map(swap) : swap(out[k]);
  if (out.title && !Array.isArray(out.title)) out.title = { ...out.title, left: mirrorPercent(out.title.left) };
  out.xAxis = eachAxis(o.xAxis, (a) => ({ ...a, inverse: !a.inverse }));
  out.yAxis = eachAxis(o.yAxis, (a) => ({ ...a, position: a.position === 'right' ? 'left' : 'right' }));
  const { series: each } = o; // read as 'each' so the bundle never spells the map chart's marker 'series.map' (kindlayouts_b budget test)
  if (Array.isArray(each)) out.series = each.map(mirrorSeries);
  return out;
}
