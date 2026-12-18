// REQ-444: Results page redesign. Lands on Use cases (Domains tree folds under it), Overview holds summary/figures, Overview > Documents lists files, the view lives in the URL.
// Usage: [--session <finished run id>]; without it the walk opens the Results run list and takes the first run. A run list with no run is a FAIL (nothing to walk).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-444', title: 'Results: Use cases default, Domains fold, Overview, Documents, URL view', needs: [],
  route: (a) => (a.session ? `/#/review/${a.session}` : '/#/review'),
  async steps(page, a) {
    const nav = page.getByRole('navigation', { name: 'Results sections' });
    if (!(await nav.waitFor({ timeout: 20000 }).then(() => true).catch(() => false)) && !a.session) {
      const runs = page.locator('[data-run]');
      a.runCount = await runs.count();
      if (a.runCount) { await runs.first().getByRole('button').first().click({ timeout: 10000 }).catch(() => {}); }
    }
    await nav.waitFor({ timeout: 30000 }).catch(() => {});
  },
  async expect(page, a) {
    const c = checks();
    const nav = page.getByRole('navigation', { name: 'Results sections' });
    const tab = (n) => nav.getByRole('tab', { name: new RegExp(`^${n}\\b`) });
    if (!(await c.visible(nav, `Results nav not shown (run list had ${a.runCount ?? 'n/a'} runs: a finished run is needed)`, 5000))) return c.failures;
    const names = (await nav.locator('[data-results-nav-item]').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim().replace(/ \d+$/, ''));
    c.ok(JSON.stringify(names) === '["Use cases","Overview"]', `nav items ${JSON.stringify(names)}`);
    c.ok((await tab('Use cases').getAttribute('aria-current')) === 'page', 'Use cases is not the default view');
    const rail = page.locator('[data-results-nav-body]');
    const toggle = rail.getByRole('button', { name: /^Domains\b/ });
    if (await c.visible(toggle, 'Domains tree not under Use cases')) {
      c.ok((await toggle.getAttribute('aria-expanded')) === 'true', 'Domains not open by default');
      await toggle.click(); c.ok((await toggle.getAttribute('aria-expanded')) === 'false', 'Domains did not fold');
      await toggle.click(); c.ok((await toggle.getAttribute('aria-expanded')) === 'true', 'Domains did not unfold');
    }
    c.ok(await page.locator('[data-use-case-row]').count() > 0, 'no use case rows on Use cases');
    c.ok(await page.locator('[data-executive-summary]').count() === 0, 'summary shows on Use cases');
    await tab('Overview').click();
    await c.visible(page.locator('[data-executive-summary]'), 'Overview: executive summary missing', 20000);
    await c.visible(page.getByRole('region', { name: 'Figures of this run' }), 'Overview: figures missing', 20000);
    c.ok(await page.locator('[data-use-case-row]').count() === 0, 'Overview shows use case rows');
    c.ok(await page.locator('[data-results-nav-body]').count() === 0, 'rail shows on Overview');
    c.ok(new URL(page.url().replace('/#/', '/')).searchParams.get('view') === 'overview' || /view=overview/.test(page.url()), `URL lacks view=overview: ${page.url().split('#')[1]}`);
    const docs = page.locator('[data-overview-panel="documents"]');
    if (await c.visible(docs, 'Overview > Documents button missing', 5000)) {
      await docs.click();
      await c.visible(page.getByRole('button', { name: /^Download / }), 'Documents lists no file to download', 15000);
    }
    await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForTimeout(3000);
    c.ok((await tab('Overview').getAttribute('aria-current').catch(() => null)) === 'page', 'reload did not keep Overview (URL view)');
    await page.goBack().catch(() => {}); await page.waitForTimeout(1500);
    return c.failures;
  },
};
main(spec, import.meta.url);
