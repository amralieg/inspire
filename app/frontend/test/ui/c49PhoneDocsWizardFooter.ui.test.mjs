// c49 CUJ-B BUG-20 (REQ-503, REQ-806): at 390 px the Generate documents wizard must fit the screen, so the footer's Cancel/Back and Next
// buttons are hit at their centre (nothing from the body or the other button on top) and are at least 24 px tall, on two pages.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { openReview } from './req512Support.mjs';

test.after(closeBrowser);

const probe = (el) => {
  const r = el.getBoundingClientRect();
  const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return { h: r.height, left: r.left, right: r.right, ok: !!top && (top === el || el.contains(top)), top: top ? `${top.tagName}.${top.className}` : null };
};

test('BUG-20: at 390 px the wizard footer buttons are reachable on the Documents and Style and color pages', async () => {
  const { ui, page, row } = await openReview();
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    // The walk's phone is a mobile device (isMobile, 2x): there a wider-than-screen page widens the layout viewport, so emulate it too.
    await (await page.context().newCDPSession(page)).send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await row('N01-U02').getByRole('checkbox').first().check();
    await row('N01-U01').getByRole('checkbox').first().check();
    await page.getByRole('toolbar', { name: 'Actions for the selected use cases' }).getByRole('button', { name: /^Generate docs for 2/ }).click();
    const dialog = page.getByRole('dialog', { name: 'Generate documents' });
    await dialog.locator('[data-docs-page="documents"]').waitFor({ timeout: 10000 });
    await page.waitForTimeout(400);
    for (const kind of ['pptx', 'pdf', 'xlsx']) { // every kind on: the most steps, so the widest step row
      const card = dialog.locator(`[data-doc-kind="${kind}"]`);
      if (await card.count() && (await card.getAttribute('aria-checked')) !== 'true') await card.click();
    }
    const check = async (label, names) => {
      const box = await dialog.evaluate((el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right }; });
      assert.ok(box.left >= 0 && box.right <= 390, `${label}: the dialog stays inside the 390 px screen: ${JSON.stringify(box)}`);
      for (const name of names) {
        const button = dialog.getByRole('button', { name });
        const hit = await button.evaluate(probe);
        assert.ok(hit.h >= 24, `${label}: ${name} is ${hit.h} px tall`);
        assert.ok(hit.left >= 0 && hit.right <= 390, `${label}: ${name} is on screen ${hit.left}..${hit.right}`);
        assert.ok(hit.ok, `${label}: ${name} is covered by ${hit.top}`);
        await button.click({ trial: true, timeout: 3000 });
      }
    };
    await check('Documents', [/^Cancel/, /^Next/]);
    for (let i = 0; i < 6 && !(await dialog.locator('[data-docs-page="style"]').count()); i += 1) {
      await dialog.getByRole('button', { name: /^Next/ }).click();
      await page.waitForTimeout(300);
    }
    await dialog.locator('[data-docs-page="style"]').waitFor({ timeout: 10000 });
    await check('Style and color', [/^Back/, /^Next/]);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
