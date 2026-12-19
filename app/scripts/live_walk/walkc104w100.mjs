// REQ-595b/595c/595d live rows on one run whose build failed or stopped. Pick the row with --row b|c|d.
import { checks, main } from './rowwalk.mjs';
const row = (process.argv.find((x, i) => process.argv[i - 1] === '--row') || 'b');
const T = { b: 'Runs: the MVP count counts built MVPs only and names failed builds', c: 'Failed build offers one set of choices', d: 'Failed build has one Report issue dialog' };
let sid = null;
const log = (...x) => console.log(`[${row}]`, ...x);
export const spec = {
  id: `REQ-595${row}`, title: T[row], needs: [],
  route: () => '/#/start',
  async steps(page, a) {
    log('served asset', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet][href]')].map((e) => (e.src || e.href).split('/').pop()))));
    const cards = await page.locator('[data-run]').evaluateAll((els) => els.map((e) => ({ id: e.getAttribute('data-run'), failed: (e.querySelector('[data-run-chip="mvps_failed"]')?.innerText || '').replace(/\s+/g, ' ').trim(), built: (e.querySelector('[data-run-chip="mvps_built"]')?.innerText || '').replace(/\s+/g, ' ').trim() })));
    log('run cards', cards.length, 'with a failed chip:', JSON.stringify(cards.filter((x) => x.failed)));
    const hit = cards.find((x) => /^[1-9]\d* failed/.test(x.failed));
    if (!hit) throw new Error('NO_FAILED_RUN: no run on this App has a failed or stopped build (every failed chip reads 0)');
    const card = page.locator(`[data-run="${hit.id}"]`);
    sid = a.failedrun || await card.getAttribute('data-run');
    if (row === 'b') {
      log('built chip:', (await card.locator('[data-run-chip="mvps_built"]').innerText()).replace(/\s+/g, ' '), '| failed chip:', (await card.locator('[data-run-chip="mvps_failed"]').innerText()).replace(/\s+/g, ' '), '| title:', await card.locator('[data-run-chip="mvps_failed"]').getAttribute('title'));
      return;
    }
    await page.goto(`${new URL(page.url()).origin}/#/build/${sid}`, { waitUntil: 'domcontentloaded' });
    await page.locator('section[aria-label="Build failed"]').first().waitFor({ timeout: 45000 });
  },
  async expect(page) {
    const c = checks();
    if (row === 'b') {
      const card = page.locator(`[data-run="${sid}"]`);
      const f = (await card.locator('[data-run-chip="mvps_failed"]').innerText()).replace(/\s+/g, ' ');
      const b = (await card.locator('[data-run-chip="mvps_built"]').innerText().catch(() => '')).replace(/\s+/g, ' ');
      c.ok(/^\d+ failed/.test(f), `failed chip reads "${f}"`);
      c.ok(/MVPs? built/.test(b) && !/failed|stopped/.test(b), `built chip reads "${b}"`);
      return c.failures;
    }
    const banners = page.locator('section[aria-label="Build failed"]');
    c.ok(await banners.count() === 1, `${await banners.count()} Build failed banners, expected 1`);
    const head = (await banners.first().locator('p').first().innerText()).trim();
    const btns = (await banners.first().locator('button, a').allInnerTexts()).map((s) => s.trim()).filter(Boolean);
    log('banner:', head, '| choices:', JSON.stringify(btns));
    const body = await page.evaluate(() => document.body.innerText);
    if (row === 'c') {
      c.ok(/The build (stopped|failed)/.test(head), `banner head "${head}"`);
      c.ok(btns.length > 0 && new Set(btns).size === btns.length, `choices repeat or missing: ${JSON.stringify(btns)}`);
    } else {
      c.ok(!/Copy diagnostics/i.test(body), 'Copy diagnostics still on the page');
      const rep = page.locator('[data-diagnostics-report]');
      c.ok(await rep.count() === 1, `${await rep.count()} Report issue buttons, expected 1`);
      await rep.first().click();
      const dlg = page.locator('[data-diagnostics-dialog]');
      if (await c.visible(dlg, 'Report issue dialog did not open')) {
        c.ok(await page.locator('[data-diagnostics-copy]').count() === 1 && await page.locator('[data-diagnostics-github]').count() === 1, 'dialog lacks Copy or Open GitHub');
        log('dialog title:', (await dlg.innerText()).split('\n')[0], '| text chars:', (await page.locator('[data-diagnostics-text]').innerText().catch(() => '')).length);
      }
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
