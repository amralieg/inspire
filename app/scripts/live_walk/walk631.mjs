// REQ-631 colour walk: value boxes are red, discovery cost (saved) green, score blue, on every screen that shows them, at 1440x900 and 1280x800.
// Usage: --session <id>. Reads every [data-metric] element on the Review list, the use case detail and the run Monitor/Overview and checks the hue of its fill or ink.
import { plural } from '../../backend/lib/plural.js';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
if (!a.session) throw new Error('--session required');
const res = results(a.out, { walk: 'walk631', session: a.session });
const browser = await launch();
const HUE = { value: [[345, 360], [0, 20]], saved: [[90, 170]], score: [[200, 260]], runValue: [[300, 360], [0, 20]] };
const hueOf = (css) => {
  const m = /rgba?\(([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:[ ,/]+([\d.]+))?/.exec(css || ''); if (!m) return null;
  const [r, g, b, al] = [+m[1] / 255, +m[2] / 255, +m[3] / 255, m[4] === undefined ? 1 : +m[4]];
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 0.05 || al === 0) return null;
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; return Math.round(h);
};
const inRange = (h, kind) => h !== null && (HUE[kind] || []).some(([lo, hi]) => h >= lo && h <= hi);
const SCREENS = [['review', `#/review/${a.session}`], ['monitor', `#/monitor/${a.session}`], ['overview', `#/overview/${a.session}`], ['runs', '#/runs']];

for (const viewport of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  const { page, log } = ctx;
  for (const [name, hash] of SCREENS) {
    const id = `C631_${name}`; const m = mark(log); const r = { id, title: `Metric colours on ${name}`, viewport, theme: 'light' };
    try {
      await page.goto(`${APP}/${hash}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
      const found = await page.locator('[data-metric]').evaluateAll((els) => els.map((e) => {
        const cs = getComputedStyle(e); return { metric: e.getAttribute('data-metric'), bg: cs.backgroundColor, fg: cs.color, border: cs.borderTopColor, text: (e.innerText || '').slice(0, 40).replace(/\n+/g, ' ') };
      }));
      r.boxes = found.length; r.bad = [];
      for (const f of found) {
        const hs = [hueOf(f.bg), hueOf(f.fg), hueOf(f.border)];
        if (!hs.some((h) => inRange(h, f.metric))) r.bad.push(`${f.metric} "${f.text}" bg=${f.bg} fg=${f.fg} hues=${hs.join('/')}`);
      }
      r.kinds = [...new Set(found.map((f) => f.metric))];
      if (!found.length) r.note = 'no [data-metric] element on this screen';
      else if (r.bad.length) r.error = `${plural(r.bad.length, 'metric element')} not in their colour: ${r.bad[0]}`;
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 400); }
    r.shot = `shots/${id}_${viewport}.png`; await page.screenshot({ path: `${a.out}/${r.shot}` }).catch(() => {});
    Object.assign(r, since(log, m));
    const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
    r.rag = r.error || dirty ? 'FAIL' : (r.boxes ? 'PASS' : 'NOT-RUN');
    res.rows.push(r); res.save(); console.log(`${r.rag} ${id} ${viewport} boxes=${r.boxes} kinds=${r.kinds} ${r.error || ''}`);
  }
  await ctx.page.context().close().catch(() => {});
}
await browser.close();
