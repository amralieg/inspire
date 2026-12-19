// REQ-1223 (wb11): ui-flow probe on the Review use-case list and the Monitor page of a finished run: 0 smallTargets, 0 plainChoices, 0 hiddenUnderFooter (REQ-608 rows; fix c5f8fcc29).
// Usage: --session <finished run id>. The Monitor "Add sample rows on the Generate data page" link only exists for a run with empty tables; it is probed when present and reported as absent otherwise.
import { readFileSync } from 'node:fs';
import { checks, main } from './rowwalk.mjs';
const PROBE = readFileSync(new URL('./uiFlowProbe.js', import.meta.url), 'utf8');
const probe = async (page) => JSON.parse(await page.evaluate(PROBE));
export const spec = {
  id: 'REQ-1223', title: 'Review + Monitor ui-flow probe: 0 small targets, 0 plain choices, 0 under footer', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) { await page.locator('[data-use-case-row]').first().waitFor({ timeout: 60000 }); },
  async expect(page, a) {
    const c = checks(); const seen = {};
    const check = async (where) => { const p = await probe(page); seen[where] = ['smallTargets', 'plainChoices', 'hiddenUnderFooter'].map((k) => `${k}=${(p[k] || []).length}`).join(' ');
      for (const k of ['smallTargets', 'plainChoices', 'hiddenUnderFooter']) c.ok(!(p[k] || []).length, `${where} ${k}: ${JSON.stringify(p[k]).slice(0, 300)}`); };
    await check('review-list');
    await page.goto(page.url().split('#')[0] + `#/monitor/${a.session}`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(5000);
    const link = page.getByRole('button', { name: 'Add sample rows on the Generate data page' });
    const present = await link.count();
    if (present) { const b = await link.first().boundingBox(); c.ok(b && b.height >= 24, `Monitor link ${b && b.height} px tall`); }
    await check('monitor');
    console.log(`REQ-1223 ${JSON.stringify(seen)} emptyTablesLinkPresent=${present}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
