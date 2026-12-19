// REQ-640: Domains show as tiles the moment each chunk answers, with a moving "chunk n of N" progress bar; after the last chunk a visible merge pass ends in "X found, merged to Y".
// Usage: --catalog <catalog to tick> (at least 9 readable tables, so the proposal runs in more than one chunk). Samples the step every 250 ms from Next on Classify.
import { checks, main } from './rowwalk.mjs';
import { until, reach } from './wk58lib.mjs';
export const spec = {
  id: 'REQ-640', title: 'Domains: tiles per chunk, moving progress, then X found merged to Y', needs: ['catalog'],
  route: () => '/#/home',
  async steps(page, a) {
    const d = await reach(page, a, 'tree');
    a.samples = [];
    const stop = { v: false };
    const sampler = (async () => {
      while (!stop.v) {
        const s = await page.evaluate(() => ({
          step: !!document.querySelector('[data-wiz-step="domains"]'),
          bar: !![...document.querySelectorAll('[role="progressbar"]')].find((e) => e.offsetParent !== null),
          text: (document.querySelector('[data-wiz-step="domains"]')?.innerText.match(/Grouping tables: chunk \d+ of \d+|Merging duplicate domains|Grouping \d+ tables? into domains/) || [''])[0],
          tiles: document.querySelectorAll('[data-wiz-domains-grid] > li:not([data-domain-add])').length,
          summary: (document.querySelector('[data-wiz-domains-summary]')?.textContent || ''),
        })).catch(() => null);
        if (s && s.step) a.samples.push({ t: Date.now(), ...s });
        await page.waitForTimeout(250);
      }
    })();
    const next = () => d.getByRole('button', { name: 'Next', exact: true });
    // A scope of 9 or more tables runs in more than one chunk: bring the Excluded tables back in (Select all, Include selected) so the proposal has several chunks.
    a.tablesBefore = await page.locator('[data-tree-list="in"] [data-tree-item]').count();
    await d.locator('[data-tree-list="out"]').getByRole('button', { name: 'Select all', exact: true }).click();
    await d.getByRole('button', { name: 'Include selected' }).click();
    await page.waitForTimeout(600);
    a.totalsLine = (await d.locator('[data-tree-totals]').innerText()).trim();
    await until(page, async () => !(await next().isDisabled()), 'Classify ready');
    await next().click();
    for (let i = 0; i < 6 && !(await d.locator('[data-wiz-step="domains"]').count()); i++) {
      await until(page, async () => (await d.locator('[role="progressbar"]:visible').count()) === 0, 'step settles', 240000);
      await until(page, async () => !(await next().isDisabled()), 'step ready');
      await next().click();
      await page.waitForTimeout(300);
    }
    await d.locator('[data-wiz-step="domains"]').waitFor({ timeout: 60000 });
    await until(page, async () => (await d.locator('[data-domains-dedupe]').count()) > 0 || ((await d.locator('[role="progressbar"]:visible').count()) === 0 && (await d.locator('[data-wiz-domains-grid]').count()) > 0), 'domains settle', 360000);
    await page.waitForTimeout(1500);
    stop.v = true; await sampler;
    a.dedupe = (await d.locator('[data-domains-dedupe]').innerText().catch(() => '')).trim();
    a.skipped = (await d.locator('[data-domains-skipped]').innerText().catch(() => '')).trim();
    a.finalTiles = await d.locator('[data-wiz-domains-grid] > li:not([data-domain-add])').count();
    a.alert = await d.locator('[role=alert]:visible').count();
  },
  async expect(page, a) {
    const c = checks();
    const S = a.samples || [];
    const chunkTexts = [...new Set(S.map((s) => s.text).filter((t) => /chunk \d+ of \d+/.test(t)))];
    const tilesWhileBar = S.filter((s) => s.bar && s.tiles > 0);
    const m = /^(\d+) found, merged to (\d+)\.$/.exec(a.dedupe || '');
    console.log('R640', JSON.stringify({ served: a.served, totals: a.totalsLine, samples: S.length, chunkTexts, tilesWhileBar: tilesWhileBar.length, firstTiles: tilesWhileBar[0] && tilesWhileBar[0].tiles, maxTiles: Math.max(0, ...S.map((s) => s.tiles)), dedupe: a.dedupe, skipped: a.skipped, finalTiles: a.finalTiles }));
    c.ok(chunkTexts.length >= 2, `progress did not move over chunks: ${JSON.stringify(chunkTexts)} (needs a multi-chunk scope)`);
    c.ok(tilesWhileBar.length > 0, 'no domain tile showed while the progress bar was still running');
    c.ok(S.some((s) => /Merging duplicate domains/.test(s.text)) || !!m, 'no visible merge pass');
    c.ok(!!m, `no "X found, merged to Y." line: "${a.dedupe}"`);
    if (m) c.ok(Number(m[2]) === a.finalTiles, `merged to ${m[2]} but ${a.finalTiles} tiles show`);
    c.ok(!a.skipped, `chunks were skipped: ${a.skipped}`);
    c.ok(a.alert === 0, 'an error alert is shown');
    return c.failures;
  },
};
main(spec, import.meta.url);
