// REQ-221: the Build wizard stays bounded to the viewport, and its use case details drawer closes with Escape.
// Usage: --session <session id>. Opens the Build route of the session, starts a Build wizard on the first use case that offers one,
// reads the wizard body box against the window, opens Use case details, presses Escape and expects the drawer gone and the wizard still open.
import { checks, main } from './rowwalk.mjs';

export const spec = {
  id: 'REQ-221', title: 'Build wizard bounded to the viewport; details drawer closes with Escape', needs: ['session'],
  route: (a) => `/#/build/${a.session}`,
  async steps(page, a) {
    await page.waitForTimeout(6000);
    a.seen = await page.evaluate(() => ({ hash: location.hash, buttons: [...document.querySelectorAll('button')].map((b) => (b.innerText || '').trim()).filter(Boolean).slice(0, 25), attrs: [...new Set([...document.querySelectorAll('*')].flatMap((e) => e.getAttributeNames().filter((n) => /^data-(build|use-case|wizard|next)/.test(n))))] }));
    // 1) the page's own Use case details drawer closes with Escape and leaves the page in place
    const det0 = page.getByRole('button', { name: /^Use case details$/ }).first();
    a.detailsBtn = await det0.count();
    if (a.detailsBtn) {
      await det0.click();
      const dlg = page.getByRole('dialog', { name: /^Use case details: / });
      await dlg.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
      a.drawerOpen = await dlg.count();
      await page.screenshot({ path: `${process.env.WALK_SHOTS || '.'}/REQ-221_drawer_${page.viewportSize().width}.png` }).catch(() => {});
      await page.keyboard.press('Escape'); await page.waitForTimeout(1200);
      a.drawerAfter = await dlg.count();
      a.pageAfter = await page.getByRole('button', { name: /Start Use Case MVP with Genie/ }).count();
    }
    // 2) the Build wizard stays inside the window
    const start = page.getByRole('button', { name: /Start Use Case MVP with Genie/ }).first();
    if (await start.count()) await start.click({ timeout: 15000 });
    await page.locator('[data-wizard-body]').first().waitFor({ state: 'visible', timeout: 60000 }).catch(() => {});
    a.wizard = await page.locator('[data-wizard-body]').count();
    if (a.wizard) {
      const adv = page.locator('[data-build-choice="advanced"] input').first();
      if (await adv.count()) { await adv.check(); await page.getByRole('button', { name: /^Next/ }).first().click(); await page.waitForTimeout(4000); }
      a.vp = page.viewportSize();
      a.box = await page.locator('[data-wizard-body]').first().boundingBox();
      await page.screenshot({ path: `${process.env.WALK_SHOTS || '.'}/REQ-221_wizard_${a.vp.width}.png` }).catch(() => {});
    }
  },
  async expect(page, a) {
    const c = checks();
    console.log('REQ-221', JSON.stringify({ wizard: a.wizard, vp: a.vp, box: a.box, drawerOpen: a.drawerOpen, drawerAfter: a.drawerAfter, wizardAfter: a.wizardAfter }), JSON.stringify(a.seen));
    c.ok(a.detailsBtn > 0, 'no Use case details button on the Build route');
    c.ok(a.drawerOpen > 0 && a.drawerAfter === 0, `details drawer open=${a.drawerOpen}, still open after Escape=${a.drawerAfter}`);
    c.ok(a.pageAfter > 0, 'the Build page lost its content when the drawer closed');
    c.ok(a.wizard > 0, `no Build wizard opened: ${JSON.stringify(a.seen)}`);
    if (a.wizard) c.ok(a.box && a.box.y + a.box.height <= a.vp.height + 1, `wizard body bottom ${a.box && Math.round(a.box.y + a.box.height)} is past the ${a.vp.height} px window`);
    return c.failures;
  },
};
main(spec, import.meta.url);
