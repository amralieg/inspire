// wk07 (REQ-101): a failed build shows the plain reason and the options (Try again, Switch technique, Build it without the App, Ask Genie, Report this failure).
// Records the served entry asset hash so the walk proves the build under test. Args: --built <entry hash>.
import { checks, main } from './rowwalk.mjs';
const OPTIONS = ['Switch technique', 'Build it without the App', 'Ask Genie to fix it my way', 'Report this failure'];
const text = async (page, n = 1500) => (await page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, n);
export const spec = {
  id: 'REQ-101', title: 'Failed build: plain reason and options', needs: [],
  route: () => '/#/start',
  async steps(page, a) {
    a.trace = [];
    await page.locator('[data-run]').first().waitFor({ timeout: 30000 });
    const failed = page.locator('[data-run]').filter({ has: page.locator('[data-run-chip="mvps_failed"]') }).first();
    const sid = await failed.getAttribute('data-run');
    await failed.click(); a.trace.push(`clicked the run card with a failed-builds chip (run ${sid})`);
    if (sid && !page.url().includes(sid)) { await page.goto(new URL(`/#/review/${sid}`, page.url()).href); a.trace.push(`card click landed elsewhere, opened run ${sid} directly`); }
    await page.locator('[data-use-case-row]').first().waitFor({ timeout: 60000 });
    const failedRows = page.locator('[data-use-case-row]').filter({ has: page.locator('[data-implement-status="failed"]') });
    const row = failedRows.first();
    a.trace.push(`use case rows: ${await page.locator('[data-use-case-row]').count()}, failed rows: ${await failedRows.count()}, url ${page.url()}`);
    await row.waitFor({ timeout: 20000 });
    a.rowText = (await row.innerText()).replace(/\s+/g, ' ').slice(0, 200);
    await row.locator('[data-row-name]').first().click();
    a.trace.push('opened the failed use case');
    await page.locator('section[aria-label="Build failed"]').first().waitFor({ timeout: 45000 }).catch(() => a.trace.push('no Build failed section after open: ' + page.url()));
  },
  async expect(page, a) {
    const c = checks();
    const entry = await page.evaluate(() => [...document.scripts].map((s) => s.src).find((s) => /\/assets\/index-/.test(s)) || '');
    const served = (entry.match(/index-([^./]+)\.js/) || [])[1] || '';
    c.ok(!a.built || served === a.built, `served entry hash ${served} != built ${a.built}`);
    a.served = served;
    const banner = page.locator('section[aria-label="Build failed"]').first();
    if (await c.visible(banner, 'no "Build failed" banner on a use case whose build failed ' + JSON.stringify(a.trace) + ' ' + (await text(page, 900)))) {
      const t = (await banner.innerText()).replace(/\s+/g, ' ');
      c.ok(/The build (failed|stopped)/.test(t), `banner heading missing: ${t.slice(0, 200)}`);
      c.ok(/Step:|failed:|because|could not|stopped/i.test(t) && t.length > 40, `banner gives no plain reason: ${t.slice(0, 300)}`);
      const body = await text(page, 20000);
      c.ok(/Try again|Rebuild/.test(body), 'no Try again / Rebuild action');
      for (const o of OPTIONS) c.ok(body.includes(o), `option missing: ${o}`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
