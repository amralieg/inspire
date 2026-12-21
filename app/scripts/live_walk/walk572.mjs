// REQ-572 (C28): "Vibe your docs" page of the Generate docs wizard: clickable examples fill the vibe text, an uploaded logo shows a preview, and the Review page names both.
// Usage: --session <id of a run with >= 1 use case>. Read only: it never presses Generate, so nothing is saved to the run.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
import { DOCS_BUTTON } from './fixture.mjs';

// A 1x1 PNG, well under the 512 KB logo limit.
const LOGO = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

export const spec = {
  id: 'REQ-572', title: 'Vibe your docs: examples fill the text, a logo previews, Review names both', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    a.clicks = [];
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 90000 });
    await page.getByRole('checkbox', { name: UC_SELECT }).first().check(); a.clicks.push('ticked the first use case');
    await page.getByRole('button', { name: DOCS_BUTTON }).first().click({ timeout: 20000 }); a.clicks.push('Generate docs');
    const dlg = page.getByRole('dialog');
    await dlg.waitFor({ timeout: 20000 });
    for (let i = 0; i < 8 && !(await dlg.locator('[data-docs-page="vibe"]').count()); i++) {
      await dlg.getByRole('button', { name: /^Next/ }).click({ timeout: 10000 }); a.clicks.push('Next');
      await page.waitForTimeout(400);
    }
    a.onVibe = await dlg.locator('[data-docs-page="vibe"]').count();
    a.examples = await dlg.locator('[data-docs-vibe-example]').count();
    await dlg.locator('[data-docs-vibe-example="0"]').click({ timeout: 10000 }); a.clicks.push('clicked example 0');
    a.exampleText = await dlg.locator('#docs-vibe-text').inputValue();
    a.exampleLabel = (await dlg.locator('[data-docs-vibe-example="0"]').innerText()).trim();
    await dlg.locator('[data-docs-logo-input]').setInputFiles({ name: 'walk-logo.png', mimeType: 'image/png', buffer: LOGO }); a.clicks.push('uploaded walk-logo.png');
    await dlg.locator('[data-docs-logo-preview]').waitFor({ timeout: 10000 }).catch(() => {});
    a.preview = await dlg.locator('[data-docs-logo-preview]').count();
    await page.screenshot({ path: `${process.env.WALK_OUT || '.'}/vibe_page.png` }).catch(() => {});
    await dlg.getByRole('button', { name: /^Next/ }).click({ timeout: 10000 }); a.clicks.push('Next to Review');
    await dlg.locator('[data-doc-review-vibe]').waitFor({ timeout: 10000 }).catch(() => {});
    a.reviewVibe = (await dlg.locator('[data-doc-review-vibe]').allInnerTexts()).join('|');
    a.reviewLogo = (await dlg.locator('[data-doc-review-logo]').allInnerTexts()).join('|');
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.onVibe > 0, 'the wizard never reached the Vibe page');
    c.ok(a.examples >= 2, `the Vibe page lists ${a.examples} examples, expected at least 2`);
    c.ok(a.exampleText && a.exampleText === a.exampleLabel, 'clicking example 0 did not put its text in the vibe box');
    c.ok(a.preview === 1, 'the uploaded logo shows no preview');
    c.ok(a.exampleText && a.reviewVibe.includes(a.exampleText), `Review does not show the vibe text: ${a.reviewVibe}`);
    c.ok(/walk-logo\.png/.test(a.reviewLogo || ''), `Review does not name the logo: ${a.reviewLogo}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
