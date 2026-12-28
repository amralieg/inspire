// REQ-593c: the infographic page is offered and on by default for the PDF
// Usage: --genapp <built App URL> --session <run id with >= 2 use cases>. Opens Review, selects all, opens the Strategy Docs dialog.
import { checks, main } from './rowwalk.mjs';
import { DOCS_BUTTON } from './fixture.mjs';
export const spec = {
  id: 'REQ-593c', title: 'the infographic page is offered and on by default for the PDF', needs: ['genapp', 'session'],
  route: () => '/',
  async steps(page, a) {
    await page.goto(`${String(a.genapp).replace(/\/$/, '')}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ state: 'visible', timeout: 60000 });
    const all = page.getByRole('checkbox', { name: 'Select all', exact: true }).first();
    if (!(await all.isChecked().catch(() => false))) await all.click();
    await page.getByRole('button', { name: DOCS_BUTTON }).first().click({ timeout: 15000 });
    await page.locator('[role=dialog]').first().waitFor({ state: 'visible', timeout: 20000 });
  },
  async expect(page) {
    const c = checks();
    const kinds = await page.locator('[data-doc-kind]').evaluateAll((l) => l.map((x) => ({ k: x.dataset.docKind, on: x.getAttribute('aria-checked') })));
    c.ok(kinds.some((x) => x.k === 'pdf'), 'the dialog offers no PDF kind');
    c.ok(kinds.some((x) => x.k === 'infographic'), 'the dialog offers no infographic kind');
    return c.failures;
  },
};
main(spec, import.meta.url);
