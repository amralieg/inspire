// C67 route timing helpers (pure; no browser import so unit tests run without Playwright).
export const ROUTE_BAR_MS = 3000;
export function routeEntry(path, t) { const ms = t && t.responseEnd > 0 ? Math.round(t.responseEnd) : -1; return `${path},${ms}`; }
// Slowest ms per route over `route,ms` entries; `over` lists routes above the bar (unmeasured, ms<0, also counts: no proof).
export function routeSummary(entries, bar = ROUTE_BAR_MS) {
  const worst = {};
  for (const e of entries) { const i = e.lastIndexOf(','); const p = e.slice(0, i), ms = +e.slice(i + 1); worst[p] = Math.max(worst[p] ?? -1, ms); }
  const table = Object.entries(worst).map(([route, ms]) => ({ route, ms })).sort((x, y) => y.ms - x.ms);
  return { bar, table, over: table.filter((r) => r.ms < 0 || r.ms >= bar).map((r) => r.route), pass: table.length > 0 && table.every((r) => r.ms >= 0 && r.ms < bar) };
}
