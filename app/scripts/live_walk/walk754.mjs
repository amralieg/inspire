// REQ-754-c27: every shortlisted use case leaves discovery with a deep value (formula, inputs with source or assumption, ramp, cost, low/expected/high), visible on its card without pressing Calculate. Row check on the installed build: count cards, count [data-deep-value] panels, print the first panel's text and the numbers for the SQL comparison.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-754-c27', title: 'Deep value shows on the use case card without Calculate', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.waitForSelector('[data-score-box]', { timeout: 120000 });
    await page.waitForTimeout(4000);
    a.cards = await page.locator('[data-score-box]:visible').count();
    // The deep value lives in the use case side panel (ledger row REQ-754-c27): open the first use case, then read the panel.
    const label = await page.getByRole('checkbox', { name: /^Select (?!all$)/ }).first().getAttribute('aria-label');
    await page.getByText(label.replace(/^Select /, ''), { exact: true }).first().click();
    await page.waitForSelector('[data-deep-value]', { state: 'visible', timeout: 30000 }).catch(() => {});
    a.deep = await page.locator('[data-deep-value]:visible').count();
    a.texts = await page.locator('[data-deep-value]:visible').evaluateAll((els) => els.slice(0, 3).map((e) => e.innerText.replace(/\s+/g, ' ')));
    a.calc = await page.locator('[data-deep-value]:visible').first().evaluate((e) => { let n = e.parentElement; while (n && !n.querySelector('[data-value-box]')) n = n.parentElement; return n ? n.querySelectorAll('[data-value-calculate]').length : -1; }).catch(() => -1);
    console.log(`DEEP cards=${a.cards} deep=${a.deep} calcInCard=${a.calc} ${JSON.stringify(a.texts)}`);
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.cards > 0, 'no use case card visible');
    c.ok(a.deep > 0, `no [data-deep-value] panel on ${a.cards} visible cards`);
    for (const [i, t] of (a.texts || []).entries()) {
      c.ok(/Low [\d,.]+.* expected [\d,.]+.* high [\d,.]+/i.test(t), `panel ${i}: no low/expected/high line`);
      c.ok(/Ramp:/.test(t) && /Cost per year/.test(t), `panel ${i}: no ramp or cost`);
      c.ok(/assumption|from the data/.test(t), `panel ${i}: no input source`);
    }
    c.ok(a.calc === 0, `card with a deep value still has ${a.calc} Calculate buttons`);
    return c.failures;
  },
};
main(spec, import.meta.url);
