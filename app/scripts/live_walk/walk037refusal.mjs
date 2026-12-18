// REQ-037: on the Build MVP wizard's last step of an existing run whose source the App cannot read, the wizard says so (SourceRefusal sentence + the grant action) and offers no enabled build.
// Usage: --session <run id> [--uc <use case title>] [--phase refuse|cleared] (cleared = after the GRANT was given back: the refusal is gone and the build button is offered).
import { checks, main } from './rowwalk.mjs';
const REFUSED = /The App cannot read its sources yet, so the build cannot start/;
const GRANT = /Let go\/inspire read these tables/;
const BUILD = /All Good, Build it Now/;
// The App-level Permission Required dialog (REQ-313) stacks over the wizard when the App cannot read a source; it is a different dialog from the wizard, so the walk dismisses it and judges the wizard alone.
const wizardOf = (page) => page.locator('[role=dialog]').filter({ hasNotText: 'Permission Required' });
const dismissPermission = async (page) => {
  const p = page.locator('[role=dialog]').filter({ hasText: 'Permission Required' });
  if (!(await p.count())) return;
  const x = p.first().locator('button[aria-label*=lose i]');
  if (await x.count()) await x.first().click().catch(() => {}); else await page.keyboard.press('Escape');
  await page.waitForTimeout(800);
};
export const spec = {
  id: 'R037_refusal', title: 'Last wizard step: unreadable source is refused in words, build is not offered', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const settle = (ms) => page.waitForTimeout(ms);
    console.log('ASSETS', (await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()))).join(' '));
    await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ state: 'visible', timeout: 60000 });
    const btn = a.uc
      ? page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${a.uc}`, exact: true }) }).getByRole('button', { name: /^(Re)?build MVP/i }).first()
      : page.getByRole('button', { name: /^(Re)?build MVP/i }).first();
    await btn.click();
    const dlg = wizardOf(page); await dlg.first().waitFor({ state: 'visible', timeout: 30000 });
    for (let k = 0; k < 14; k++) {
      await dismissPermission(page);
      if (await dlg.locator('[data-source-refused]').count() || await dlg.getByRole('button', { name: BUILD }).count()) break;
      const gone = dlg.getByText(/is not one go\/inspire built that you can open/);
      if (await gone.count()) { await dlg.getByRole('radio', { name: /Create a new App/ }).first().check().catch(() => {}); await settle(1500); }
      const n = dlg.getByRole('button', { name: /^Next/ });
      for (let w = 0; w < 60 && (await n.first().isDisabled().catch(() => false)); w++) await settle(2000);
      if (!(await n.count())) break;
      // The 403 re-check can re-open the Permission Required dialog between the dismiss and the click (q037r10: Next click timed out, dialog on top): dismiss and retry on a short timeout.
      for (let t = 0; t < 5; t++) { await dismissPermission(page); if (await n.first().click({ timeout: 4000 }).then(() => true, () => false)) break; }
      await settle(2500);
    }
    await settle(5000); // the access preflight settles
    await dismissPermission(page);
  },
  async expect(page, a) {
    const c = checks(); const dlg = wizardOf(page);
    // Every open dialog, <details> expanded: a stacked Permission Required dialog made innerText on the whole locator throw (strict mode), which logged an empty DIALOG and hid why the wizard was covered.
    const text = (await page.evaluate(() => [...document.querySelectorAll('[role=dialog]')].map((d) => { d.querySelectorAll('details').forEach((x) => { x.open = true; }); return d.innerText; }).join(' || ')).catch(() => '')).replace(/\s+/g, ' ');
    console.log('DIALOG', text.slice(0, 1200));
    const buildEnabled = async () => { const b = dlg.getByRole('button', { name: BUILD }); return (await b.count()) > 0 && !(await b.first().isDisabled()); };
    if (a.phase === 'cleared') {
      c.ok(await dlg.locator('[data-source-refused]').count() === 0, 'the refusal is still shown after the grant was given back');
      c.ok(await buildEnabled(), 'the build button is not offered after the grant was given back');
    } else {
      c.ok(await dlg.locator('[data-source-refused]').count() === 1 && REFUSED.test(text), `the last step has no refusal sentence: ${text.slice(0, 200)}`);
      c.ok(await dlg.getByRole('button', { name: GRANT }).count() > 0, 'no "Let go/inspire read these tables" action');
      c.ok(!(await buildEnabled()), 'an enabled "All Good, Build it Now" is offered although the App cannot read the source');
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
