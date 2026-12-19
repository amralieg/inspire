// REQ-1378 (REQ-C65-005): on an installed build the Monitor and Review pages of a finished run hold the ui-flow probe at 0 smallTargets, 0 plainChoices and 0 hiddenUnderFooter,
// at 1440x900 and 1280x800. Args: --session <finished run id>. Run: node walkhw06_1378.mjs --session ID. The probe is the repo's frontend/test/ui/support/uiFlowProbe.js; the submitter copies it next to this file.
import fs from 'node:fs';
import { checks, main } from './rowwalk.mjs';

const PROBE_PATHS = ['./uiFlowProbe.js', '../../frontend/test/ui/support/uiFlowProbe.js'].map((p) => new URL(p, import.meta.url));
const PROBE = fs.readFileSync(PROBE_PATHS.find((p) => fs.existsSync(p)), 'utf8');
const probe = async (page) => JSON.parse(await page.evaluate(PROBE));
const ZERO = ['smallTargets', 'plainChoices', 'hiddenUnderFooter'];

export const spec = {
  id: 'REQ-1378', title: 'Monitor and Review pages hold the ui-flow probe (0 smallTargets, plainChoices, hiddenUnderFooter)', needs: ['session'],
  route: (a) => `/#/monitor/${a.session}`,
  async steps(page) { await page.locator('main, [data-page], #root').first().waitFor({ timeout: 30000 }); await page.waitForTimeout(3000); },
  async expect(page, a) {
    const c = checks();
    const monitor = await probe(page);
    for (const k of ZERO) c.ok((monitor[k] || []).length === 0, `Monitor ${k}: ${JSON.stringify(monitor[k]).slice(0, 300)}`);
    await page.goto(`${new URL(page.url()).origin}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(5000);
    const chips = page.locator('[data-uc-type], [data-type-chip], [aria-pressed]');
    c.ok((await chips.count()) > 0, 'Review shows no use case type chips (no finished run, or the page did not render)');
    const review = await probe(page);
    for (const k of ZERO) c.ok((review[k] || []).length === 0, `Review ${k}: ${JSON.stringify(review[k]).slice(0, 300)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
