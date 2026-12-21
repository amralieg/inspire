// REQ-1223 (walkf608b R02): the Monitor and Review pages hold the ui-flow probe at 0 smallTargets, 0 plainChoices and 0 hiddenUnderFooter at 1440x900 and 1280x800.
// Usage: --session <finished run id>. uiFlowProbe.js is a copy of frontend/test/ui/support/uiFlowProbe.js (the walk folder is all that is uploaded).
import { readFileSync } from 'node:fs';
import { checks, main, untilFinished } from './rowwalk.mjs';
const PROBE = readFileSync(new URL('./uiFlowProbe.js', import.meta.url), 'utf8');
const probe = async (page) => JSON.parse(await page.evaluate(PROBE));
export const spec = {
  id: 'REQ-1223', title: 'Monitor and Review: no small targets, plain choices or text under the footer', needs: ['session'],
  route: (a) => `/#/monitor/${a.session}`,
  async steps(page, a) { await untilFinished(page, a.session); await page.goto(page.url().split('#')[0] + `#/monitor/${a.session}`, { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(4000); },
  async expect(page, a) {
    const c = checks();
    const link = page.getByRole('button', { name: /Add sample rows on the Generate data page/ });
    const shown = await link.count();
    const m = await probe(page);
    c.ok(m.smallTargets.length === 0, `Monitor smallTargets: ${JSON.stringify(m.smallTargets).slice(0, 300)}`);
    if (shown) { const h = await link.first().evaluate((e) => Math.round(e.getBoundingClientRect().height)); c.ok(h >= 24, `Monitor empty-tables link is ${h} px tall`); }
    console.log(`monitor smallTargets=${m.smallTargets.length} emptyTablesLink=${shown ? 'shown' : 'not on this run'}`);
    await page.goto(page.url().split('#')[0] + `#/review/${a.session}`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor({ timeout: 45000 }).catch(() => c.ok(false, 'Review use case list not shown'));
    await page.getByRole('tab', { name: /^Use cases/ }).first().click({ timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(2500);
    const r = await probe(page);
    c.ok(r.plainChoices.length === 0, `Review plainChoices: ${JSON.stringify(r.plainChoices).slice(0, 300)}`);
    c.ok(r.hiddenUnderFooter.length === 0, `Review hiddenUnderFooter: ${JSON.stringify(r.hiddenUnderFooter).slice(0, 300)}`);
    c.ok(r.smallTargets.length === 0, `Review smallTargets: ${JSON.stringify(r.smallTargets).slice(0, 300)}`);
    console.log(`review plainChoices=${r.plainChoices.length} hiddenUnderFooter=${r.hiddenUnderFooter.length} smallTargets=${r.smallTargets.length}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
