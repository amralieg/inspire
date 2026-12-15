// REQ-070 live walk: the dev-green fixes that show in an installed App. Rows per viewport (1440x900, 1280x800):
// W070-A build: /api/defaults reports the dev build and the served index script is the build's asset.
// W070-B dark theme: tertiary text is #a2a1a7, weaker than secondary (#a3a2a8) and primary (#f5f5f4), contrast over the page background stays AA (>= 4.5).
// W070-C launch follow route: GET /api/run/launch/<unknown id> answers 404 (a launch that never existed), never a 500 and never a hang.
// Usage: --expect-sha <short sha> --asset <index-XXXX.js>
import { args, APP, launch, openContext, settle, results, mark, since } from './walklib.mjs';
const a = args();
const out = a.out;
const lum = (rgb) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]); };
const ratio = (x, y) => { const [h, l] = [lum(x), lum(y)].sort((p, q) => q - p); return (h + 0.05) / (l + 0.05); };
const hex = (s) => { const m = /^#?([0-9a-f]{6})$/i.exec(String(s).trim()); return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : null; };
const res = results(out, { walk: 'W070', title: 'REQ-070 live rows' });
const browser = await launch();
let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'dark' });
  const rows = [];
  const m0 = mark(log);
  await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await settle(page, 4000);
  const row = (id, title, failures, extra = {}) => { rows.push({ id: `${id}_${viewport}`, viewport, title, failures, shot: `shots/${id}_${viewport}.png`, ...extra }); };
  // A
  const fa = [];
  const ver = await (await page.request.get(APP + '/api/defaults')).json().then((d) => ({ build: d.build, agentVersion: d.agentVersion })).catch((e) => ({ err: String(e) }));
  const scripts = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((s) => s.getAttribute('src')));
  if (!JSON.stringify(ver).includes(a['expect-sha'])) fa.push(`version ${JSON.stringify(ver).slice(0, 160)} lacks ${a['expect-sha']}`);
  if (!scripts.some((s) => s.includes(a.asset))) fa.push(`served scripts ${scripts.join(',')} lack ${a.asset}`);
  row('W070-A', 'served build and asset hash', fa, { version: ver, scripts });
  await page.screenshot({ path: `${out}/shots/W070-A_${viewport}.png` });
  // B
  const fb = [];
  const t = await page.evaluate(() => {
    const cs = getComputedStyle(document.documentElement);
    const g = (n) => cs.getPropertyValue(n).trim();
    return { theme: document.documentElement.getAttribute('data-theme') || document.documentElement.className, primary: g('--t-text-primary'), secondary: g('--t-text-secondary'), tertiary: g('--t-text-tertiary'), bg: getComputedStyle(document.body).backgroundColor };
  });
  const bg = /rgb\((\d+), (\d+), (\d+)/.exec(t.bg)?.slice(1).map(Number);
  if (t.tertiary.toLowerCase() !== '#a2a1a7') fb.push(`tertiary is ${t.tertiary}, expected #a2a1a7 (is the dark theme active? theme=${t.theme})`);
  const [p, s, q] = [hex(t.primary), hex(t.secondary), hex(t.tertiary)];
  if (!(p && s && q && bg)) fb.push(`cannot read tokens ${JSON.stringify(t)}`);
  else {
    const [cp, cs2, cq] = [ratio(p, bg), ratio(s, bg), ratio(q, bg)];
    t.contrast = { primary: +cp.toFixed(2), secondary: +cs2.toFixed(2), tertiary: +cq.toFixed(2) };
    if (!(cp > cs2 && cs2 > cq)) fb.push(`strength order broken: ${JSON.stringify(t.contrast)}`);
    if (cq < 4.5) fb.push(`tertiary contrast ${cq.toFixed(2)} < 4.5`);
  }
  row('W070-B', 'dark theme text strength order', fb, { tokens: t });
  await page.screenshot({ path: `${out}/shots/W070-B_${viewport}.png` });
  // C
  const fc = [];
  const r = await page.request.get(APP + '/api/run/launch/does-not-exist-070').then(async (x) => ({ status: x.status(), body: (await x.text()).slice(0, 200) })).catch((e) => ({ err: String(e) }));
  if (r.status !== 404) fc.push(`unknown launch answered ${JSON.stringify(r)}, expected 404`);
  row('W070-C', 'launch follow route, unknown id', fc, { answer: r });
  await page.screenshot({ path: `${out}/shots/W070-C_${viewport}.png` });
  const l = since(log, m0);
  for (const x of rows) {
    // the deliberate 404 of row C is not an error
    const bad = l.badResponses.filter((b) => !(x.id.startsWith('W070-C') && b.startsWith('404') && b.includes('/api/run/launch/')));
    Object.assign(x, { consoleErrors: l.consoleErrors, pageErrors: l.pageErrors, badResponses: bad });
    x.rag = !x.failures.length && !l.consoleErrors.length && !l.pageErrors.length && !bad.length ? 'PASS' : 'FAIL';
    if (x.rag !== 'PASS') red++;
    console.log(`${x.rag} ${x.id} ${x.failures.join(' | ')} console=${l.consoleErrors.length} page=${l.pageErrors.length} bad=${bad.join(',')}`);
    res.rows.push(x);
  }
  await context.close();
}
await browser.close();
res.save();
process.exit(red ? 1 : 0);
