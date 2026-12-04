// RC7W-W4-13 (T-VAL-02): the Each kind page shows its kind icon as an svg (not a bare emoji glyph that renders as a tofu box)
// and leaves no empty band above the footer at 1440x900 (dialog size stays fixed).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { goTo, mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

test('W4-13: Each kind page icon is an svg and the content leaves no gap over 48 px above the footer at 1440', async () => {
  const { ui, card, page } = await openCard(mountWizard());
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'kinds');
    const kindsIcons = await dialog.locator('[data-wizard-page="kinds"] [aria-hidden="true"]').evaluateAll((n) => n.map((e) => ({ svg: Boolean(e.querySelector('svg')) || e.tagName === 'svg', text: e.textContent.trim() })));
    assert.ok(kindsIcons.length, 'kinds page has icons');
    assert.deepEqual(kindsIcons.filter((i) => i.text), [], 'no text glyph icons on the Kinds page');
    await dialog.getByRole('button', { name: 'Next', exact: true }).click();
    await dialog.locator('[data-wizard-page^="driver:"]').waitFor();
    await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
    const m = await page.evaluate(() => {
      const dlg = document.querySelector('[role=dialog]');
      const pg = dlg.querySelector('[data-wizard-page^="driver:"]');
      const title = pg.querySelector('[data-kind-title]');
      const icon = title.parentElement.parentElement.firstElementChild;
      const body = dlg.querySelector('[data-wizard-body]');
      const bodyBottom = body.getBoundingClientRect().bottom - parseFloat(getComputedStyle(body).paddingBottom);
      const kids = [...pg.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().height > 0);
      const contentBottom = Math.max(...kids.map((e) => e.getBoundingClientRect().bottom));
      return { svg: Boolean(icon.querySelector('svg')), text: icon.textContent.trim(), gap: bodyBottom - contentBottom };
    });
    console.log(`each-kind icon svg ${m.svg} text "${m.text}" gap ${m.gap}`);
    assert.equal(m.svg, true, 'title icon is an svg');
    assert.equal(m.text, '', 'title icon has no text glyph');
    assert.ok(m.gap <= 48, `empty band above the footer ${m.gap}px`);
  } finally { await ui.close(); }
});
