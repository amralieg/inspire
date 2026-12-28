// REQ-593g: one PDF page and one PPTX slide per use case, the use case id in the title
// Usage: --genapp <built App URL> --session <run id with >= 2 use cases>. Opens Review, selects all, opens the Strategy Docs dialog.
import { checks, main } from './rowwalk.mjs';
import { DOCS_BUTTON } from './fixture.mjs';
export const spec = {
  id: 'REQ-593g', title: 'one PDF page and one PPTX slide per use case, the use case id in the title', needs: ['genapp', 'session'],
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
    const kinds = await page.locator('[data-doc-kind]').evaluateAll((l) => l.map((x) => x.dataset.docKind));
    c.ok(kinds.includes('pdf') && kinds.includes('pptx'), `the dialog offers ${kinds.join(',')}, not both pdf and pptx`);
    // One page or slide per use case with its id in the title is proven on the file bytes by test/c98Req593gUcPageSlide.test.mjs; walk620 generates and lists the files.
    return c.failures;
  },
};
main(spec, import.meta.url);
