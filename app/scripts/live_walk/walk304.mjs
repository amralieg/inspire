// REQ-304 (Amr: "put Demo below No data and Generated data"): the demo is its own row on the start page, not a third column beside the start choices.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-304', title: 'Demo sits on its own row, first of Previous runs', needs: [],
  route: () => '/',
  async steps(page) { const b = page.getByRole('button', { name: 'Get Started', exact: true }).first(); if (await b.isVisible().catch(() => false)) await b.click(); },
  async expect(page) {
    const c = checks();
    await c.visible(page.locator('[data-run="demo"]'), 'no demo row on the start page');
    const order = await page.locator('[data-run]').evaluateAll((els) => els.map((el) => el.getAttribute('data-run')));
    c.ok(order[0] === 'demo', `the demo row is not first: ${order}`);
    c.ok(await page.getByRole('button', { name: 'Open the demo', exact: true }).count() === 1, 'not exactly one Open the demo control');
    return c.failures;
  },
};
main(spec, import.meta.url);
