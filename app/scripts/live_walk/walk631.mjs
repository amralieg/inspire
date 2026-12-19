// REQ-631: the three headline figures wear one colour each: value red, Discovery cost saved green, score blue. Usage: no extra args.
// Opens Runs (#/choose), reads the computed fill of every [data-metric] box on the run cards, then opens the first run's results page and reads its header cards.
import { checks, main } from './rowwalk.mjs';
import { servedAssets } from './wk58lib.mjs';
const hue = (rgb) => { const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(rgb || ''); if (!m) return 'none'; const [r, g, b] = [+m[1], +m[2], +m[3]]; if (Math.max(r, g, b) - Math.min(r, g, b) < 6) return 'neutral'; return r >= g && r >= b ? 'red' : g >= r && g >= b ? 'green' : 'blue'; };
export const spec = {
  id: 'REQ-631', title: 'Value red, Discovery cost saved green, score blue on the run boxes and the run header', needs: [],
  route: () => '/#/choose',
  async steps(page, a) {
    a.served = await servedAssets(page);
    await page.locator('[data-run]').first().waitFor({ timeout: 45000 }).catch(() => {});
    a.runs = await page.locator('[data-run]').count();
    const read = () => page.evaluate(() => [...document.querySelectorAll('[data-metric]')].filter((e) => e.offsetParent !== null).map((e) => { const cs = getComputedStyle(e); return { metric: e.getAttribute('data-metric'), tag: e.tagName, attrs: [...e.attributes].map((x) => x.name).filter((n) => n.startsWith('data-')).join(' '), bg: cs.backgroundColor, color: cs.color }; }));
    a.cards = await read();
    if (a.runs > 0) {
      await page.locator('[data-run]').first().click({ timeout: 20000 }).catch(() => {});
      await page.locator('[data-run-header-value]').first().waitFor({ timeout: 45000 }).catch(() => {});
      await page.waitForTimeout(1500);
      a.header = await read();
      a.tiles = await page.evaluate(() => ['value', 'saved', 'score'].map((m) => ({ m, n: document.querySelectorAll(`[data-metric-tile="${m}"]`).length })));
    }
  },
  async expect(page, a) {
    const c = checks();
    console.log('R631', JSON.stringify({ served: a.served, runs: a.runs, cards: a.cards, header: a.header, tiles: a.tiles }));
    c.ok(a.runs > 0, 'no run exists on this App: the Runs page has no run box to check');
    const want = { value: 'red', saved: 'green', score: 'blue' };
    for (const where of ['cards', 'header']) for (const e of a[where] || []) {
      const h = hue(e.bg);
      if (h === 'none' || h === 'neutral') continue; // a transparent wrapper: its filled child carries the colour
      c.ok(h === want[e.metric], `${where}: ${e.tag}[${e.attrs}] metric ${e.metric} is ${h}, expected ${want[e.metric]}`);
    }
    for (const m of ['value', 'saved', 'score']) c.ok((a.cards || []).concat(a.header || []).some((e) => e.metric === m && hue(e.bg) === want[m]) || (a.tiles || []).some((t) => t.m === m && t.n > 0), `no ${m} box found in ${want[m]}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
