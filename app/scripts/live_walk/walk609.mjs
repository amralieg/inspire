// REQ-609: Review run header: row 1 name + Refresh + three counts on one row; two equal-height cards; one-line disclaimer with Why?; "See the hours" table is editable and shows the run's total.
// Usage: --session <run id with use cases>.
import { checks, main } from './rowwalk.mjs';
const heights = (page) => page.evaluate(() => ['Business value at stake', 'Discovery effort saved'].map((n) => { const e = document.querySelector(`[aria-label="${n}"]`); return e ? Math.round(e.getBoundingClientRect().height) : -1; }));
export const spec = {
  id: 'REQ-609', title: 'Run header: counts row, equal cards, disclaimer + Why?, editable hours', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) { await page.locator('[data-run-stat]').first().waitFor({ state: 'visible', timeout: 60000 }); await page.waitForTimeout(1500); },
  async expect(page) {
    const c = checks();
    const tops = await page.locator('[data-run-stat]').evaluateAll((l) => l.map((e) => Math.round(e.getBoundingClientRect().top)));
    c.ok(tops.length === 3 && new Set(tops).size === 1, `three counts on one row, tops=${tops}`);
    c.ok(await page.getByRole('button', { name: /Refresh/ }).first().isVisible(), 'no Refresh button');
    const value = page.locator('[aria-label="Business value at stake"]'); const cost = page.locator('[aria-label="Discovery effort saved"]');
    c.ok(await value.count() && await cost.count(), 'a header card is missing');
    const h0 = await heights(page); c.ok(h0[0] === h0[1] && h0[0] > 0, `cards unequal height ${h0}`);
    c.ok(/An estimate, not a promise\./.test(await value.innerText()), 'one-line disclaimer missing in the value card');
    await value.getByRole('button', { name: 'Why?' }).click();
    c.ok(await page.locator('[data-value-disclaimer]').count() === 1, 'Why? did not open the full text');
    const h1 = await heights(page); c.ok(h1[0] === h1[1], `cards unequal height with Why? open ${h1}`);
    const toggle = cost.getByRole('button', { name: /^See the hours/ });
    c.ok(await toggle.count() === 1, 'no See the hours button on the Discovery effort saved card');
    await toggle.click();
    for (const l of ['Use cases written', 'MVPs built', 'Documents written']) c.ok(await cost.getByText(l, { exact: true }).isVisible().catch(() => false), `hours row ${l} missing`);
    const field = cost.getByLabel('Hours for each use cases written'); const before = await cost.innerText();
    await field.fill('11'); await page.waitForTimeout(500);
    c.ok((await cost.innerText()) !== before, 'editing the hours did not change the card total');
    c.ok(await cost.getByRole('button', { name: 'Save for all runs' }).isVisible().catch(() => false), 'no Save for all runs');
    c.ok(await cost.getByRole('button', { name: 'Reset to typical' }).isVisible().catch(() => false), 'no Reset to typical');
    await cost.getByRole('button', { name: 'Reset to typical' }).click().catch(() => {});
    return c.failures;
  },
};
main(spec, import.meta.url);
