// REQ-366: the Start page shows, per run, "Profile: <name>" when a profile was saved with it, and More > Download profile saves inspire_profile_<name>.json; disabled for a run with no profile.
// Usage: --withprofile <session id of a run linked to a saved profile> --noprofile <session id of a run with none>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-366', title: 'Start page: run shows its saved profile, Download profile works, disabled without one', needs: ['withprofile', 'noprofile'],
  route: () => '/#/home',
  async steps(page) { await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 20000 }); await page.getByRole('button', { name: 'Start New Discovery' }).first().waitFor({ timeout: 60000 }); await page.getByRole('button', { name: 'View all runs' }).first().click({ timeout: 20000 }).catch(() => {}); await page.waitForTimeout(4000); },
  async expect(page, a) {
    const c = checks();
    const withP = page.locator(`[data-run="${a.withprofile}"]`); const noP = page.locator(`[data-run="${a.noprofile}"]`);
    if (!(await c.visible(withP, `run ${a.withprofile} not listed on the Start page`, 60000))) return c.failures;
    const badge = (await withP.locator('[data-run-profile]').first().innerText().catch(() => '')).trim();
    c.ok(/^Profile: \S/.test(badge), `profile badge missing or empty: "${badge}"`);
    await withP.getByRole('button', { name: /^More for / }).click();
    const item = page.getByRole('menuitem', { name: 'Download profile' });
    c.ok((await item.getAttribute('aria-disabled')) !== 'true', 'Download profile disabled for a run with a profile');
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }).catch(() => null), item.click()]);
    c.ok(!!dl, 'no file was downloaded');
    if (dl) c.ok(/^inspire_profile_.+\.json$/.test(dl.suggestedFilename()), `download named ${dl.suggestedFilename()}`);
    await page.keyboard.press('Escape');
    if (await c.visible(noP, `run ${a.noprofile} not listed`, 15000)) {
      c.ok((await noP.locator('[data-run-profile]').count()) === 0, 'a run with no profile shows a Profile badge');
      await noP.getByRole('button', { name: /^More for / }).click();
      c.ok((await page.getByRole('menuitem', { name: 'Download profile' }).getAttribute('aria-disabled')) === 'true', 'Download profile is enabled for a run with no profile');
      await page.keyboard.press('Escape');
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
