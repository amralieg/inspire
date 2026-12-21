// REQ-366: each run on Start that was started with a saved profile shows "Profile: <name>" and offers Download profile in its More menu; a run without one shows no
// profile line and the menu item is disabled. Usage: --run <run id with a profile> [--plainrun <run id without one>]. Not submitted until the walk runner is fixed.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-366', title: 'Start: a run shows its saved profile and offers Download profile', needs: ['run'],
  route: () => '/#/start',
  async steps(page, a) { await page.locator(`[data-run="${a.run}"]`).first().waitFor({ timeout: 30000 }); },
  async expect(page, a) {
    const c = checks();
    const withProfile = page.locator(`[data-run="${a.run}"]`).first();
    const line = withProfile.locator('[data-run-profile]');
    if (await c.visible(line, `run ${a.run} shows no profile line`)) c.ok(/^Profile: \S/.test((await line.innerText()).trim()), 'profile line does not read "Profile: <name>"');
    await withProfile.getByRole('button', { name: /^More for / }).click();
    const item = page.getByRole('menuitem', { name: 'Download profile' });
    if (await c.visible(item, 'More menu has no Download profile')) {
      c.ok((await item.getAttribute('aria-disabled')) !== 'true', 'Download profile is disabled for a run with a profile');
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), item.click()]).catch(() => [null]);
      c.ok(dl && /^inspire_profile_.+\.json$/.test(dl.suggestedFilename()), 'Download did not save inspire_profile_<name>.json');
    }
    await page.keyboard.press('Escape');
    if (a.plainrun) {
      const plain = page.locator(`[data-run="${a.plainrun}"]`).first();
      c.ok((await plain.locator('[data-run-profile]').count()) === 0, 'a run without a profile shows a profile line');
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
