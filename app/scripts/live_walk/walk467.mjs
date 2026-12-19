// REQ-467 on an installed build: the Use cases tab has no "Calculate for all" button and no global value progress bar; each card keeps its own Calculate/Edit value.
// REQ-784 later added Calculate value for the TICKED use cases back, so a bar with a count is allowed, never a button for all. Usage: --session <run id>.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
const seen = {};
export const spec = {
  id: 'REQ-467', title: 'No Calculate-for-all button and no global value progress bar; per-card Calculate stays', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    const probe = () => page.evaluate(() => ({
      forAll: [...document.querySelectorAll('button')].map((b) => b.innerText.trim()).filter((t) => /calculate(d)?( value)? (for )?all\b/i.test(t)),
      progress: document.querySelectorAll('[data-bulk-progress], [aria-label="Value calculation progress"]').length,
      perCard: [...document.querySelectorAll('button')].filter((b) => /^\+?\s*(Calculate value|Edit value)(\s+at stake)?$/i.test(b.innerText.trim().replace(/\s+/g, ' '))).length,
      bulkButtons: [...document.querySelectorAll('button')].map((b) => b.innerText.trim()).filter((t) => /^Calculate value for \d+/.test(t)),
    }));
    seen.untouched = await probe();
    await page.getByRole('checkbox', { name: UC_SELECT }).first().check();
    await page.waitForTimeout(1500);
    seen.ticked = await probe();
    seen.runBar = await page.evaluate(() => document.querySelectorAll('[data-value-run-progress]').length); seen.forAllAny = await page.evaluate(() => [...document.querySelectorAll('button,a')].map((b) => b.innerText.trim()).filter((t) => /calculate.*\ball\b/i.test(t) && !/select all/i.test(t))); console.log('probe467', JSON.stringify(seen));
  },
  async expect() {
    const c = checks(); const u = seen.untouched || {}, t = seen.ticked || {};
    c.ok(u.forAll?.length === 0, `Calculate-for-all button present: ${u.forAll}`);
    c.ok(t.forAll?.length === 0, `Calculate-for-all button after ticking one: ${t.forAll}`);
    c.ok(u.progress === 0 && t.progress === 0, `global value progress bar present: ${u.progress}/${t.progress}`);
    c.ok(u.perCard > 0, 'no per-card Calculate value / Edit value button');
    c.ok(u.bulkButtons?.length === 0, `bulk Calculate with nothing ticked: ${u.bulkButtons}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
