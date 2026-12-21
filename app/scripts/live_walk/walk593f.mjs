// REQ-593f: PDF and PPTX are offered together so both deliveries carry the same Problem/Opportunity, Solution, Benefits, Value content
// Usage: --genapp <built App URL> --session <run id with >= 2 use cases>. Opens Review, selects all, opens the Strategy Docs dialog.
import { checks, main } from './rowwalk.mjs';
import { DOCS_BUTTON } from './fixture.mjs';
export const spec = {
  id: 'REQ-593f', title: 'PDF and PPTX are offered together so both deliveries carry the same Problem/Opportunity, Solution, Benefits, Value content', needs: ['genapp', 'session'],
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
    // The label and disclaimer content of the generated files is proven on their bytes by test/req593fPdfLabels.test.mjs and req593fPptxLabels.test.mjs; walk620 generates and lists the files.
    return c.failures;
  },
};
main(spec, import.meta.url);
