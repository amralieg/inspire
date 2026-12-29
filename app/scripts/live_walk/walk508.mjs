// REQ-508 (Calm Console): one stepper at the top that shows exactly the phases of the run, one theme, no horizontal overflow on any page.
// Usage: --session <run id>. Visits Start, Runs and Review; a page that overflows or shows no stepper where one is expected is a FAIL.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-508', title: 'Calm Console: consistent header, stepper, theme and no overflow', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    this.seen = [];
    const base = page.url().split('#')[0];
    for (const [name, hash] of [['review', `#/review/${a.session}`], ['start', '#/'], ['runs', '#/runs']]) {
      await page.goto(`${base}${hash}`, { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(2500);
      this.seen.push({ name, ...(await page.evaluate(() => ({ overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        h1: document.querySelectorAll('h1').length, bg: getComputedStyle(document.body).backgroundColor, steppers: document.querySelectorAll('[data-run-stepper],[data-stepper],[aria-label*="tep" i]').length }))) });
    }
  },
  async expect(page) {
    const c = checks();
    for (const s of this.seen || []) { c.ok(!s.overflow, `${s.name}: horizontal overflow`); c.ok(s.h1 === 1, `${s.name}: ${s.h1} page titles, expected 1`); }
    if (this.seen) {
      c.ok(new Set(this.seen.map((s) => s.bg)).size === 1, `page background differs between pages: ${this.seen.map((s) => s.bg).join(' | ')}`);
      c.ok(this.seen.find((s) => s.name === 'review')?.steppers > 0, 'no stepper on the Review page');
    }
    const keys = await page.$$eval('[data-run-stepper] [data-run-step]', (els) => els.map((e) => e.getAttribute('data-run-step')));
    const cols = await page.$$eval('[data-run-stepper] [data-run-step-column]', (els) => [...new Set(els.map((e) => e.getAttribute('data-run-step-column')))]);
    c.ok(keys.length === 8, `run stepper shows ${keys.length} steps, expected 8 (7 phases, the last holding Build Databricks AI instructions and Write documents side by side)`);
    c.ok(cols.length === 7, `run stepper shows ${cols.length} phases, expected 7`);
    return c.failures;
  },
};
main(spec, import.meta.url);
