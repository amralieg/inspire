// REQ-457 REQ-457a: the Build wizard's first step asks "How should I build the App?": Standard (default, recommended) = How to build, What, Look, Build; Advanced keeps every step; no Measure step.
// Usage: --session <finished run id> [--uc <title>]. Opens Build MVP on one use case, reads step 1, then flips to Advanced and back.
import { checks, main } from './rowwalk.mjs';
export const STANDARD = ['1. How to build', '2. What', '3. Look', '4. Build'];
export const spec = {
  id: 'REQ-457', title: 'Build wizard: first step picks Standard or Advanced; Standard is What, Look, Build; no Measure step', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ state: 'visible', timeout: 60000 });
    const row = a.uc ? page.locator('tr,li,div').filter({ hasText: a.uc }).last() : page;
    await row.getByRole('button', { name: /^(Re)?build MVP/i }).first().click({ timeout: 20000 });
    await page.locator('[role=dialog]').waitFor({ state: 'visible', timeout: 30000 });
    // The step list renders only once the wizard is ready (stepsReady), so wait for both before reading (q457r3 read them too early).
    await page.getByRole('heading', { name: 'How should I build the App?', exact: true }).waitFor({ state: 'visible', timeout: 30000 }).catch(() => {});
    await page.locator('[data-wizard-header] ol li').first().waitFor({ state: 'visible', timeout: 30000 }).catch(() => {});
    a.heading = await page.getByRole('heading', { name: 'How should I build the App?', exact: true }).count();
    a.std = await page.locator('[data-build-choice="standard"] input').isChecked().catch(() => null);
    a.adv = await page.locator('[data-build-choice="advanced"] input').isChecked().catch(() => null);
    a.badges = await page.locator('[data-recommended]').count();
    a.stdBadge = await page.locator('[data-build-choice="standard"] [data-recommended]').count();
    a.stdText = await page.locator('[data-build-choice="standard"]').innerText().catch(() => '');
    a.advText = await page.locator('[data-build-choice="advanced"]').innerText().catch(() => '');
    a.stdSteps = await page.locator('[data-wizard-header] ol li').allTextContents();
    await page.locator('[data-build-choice="advanced"]').click({ timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(800);
    a.advSteps = await page.locator('[data-wizard-header] ol li').allTextContents();
    await page.locator('[data-build-choice="standard"]').click({ timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(500);
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.heading === 1, 'step 1 heading "How should I build the App?" not shown');
    c.ok(a.std === true && a.adv === false, `Standard must be pre-selected (standard=${a.std}, advanced=${a.adv})`);
    c.ok(a.badges === 1 && a.stdBadge === 1, `one Recommended badge on Standard (all=${a.badges}, standard=${a.stdBadge})`);
    c.ok(/Standard MVP build settings/.test(a.stdText || ''), 'Standard label missing');
    c.ok(/Advanced MVP build settings/.test(a.advText || ''), 'Advanced label missing');
    c.ok(JSON.stringify(a.stdSteps.map((s) => s.trim())) === JSON.stringify(STANDARD), `Standard steps are ${JSON.stringify(a.stdSteps)}`);
    c.ok(a.advSteps.length > a.stdSteps.length, `Advanced has more steps than Standard (${a.advSteps.length} vs ${a.stdSteps.length})`);
    c.ok(!a.stdSteps.concat(a.advSteps).some((s) => /Measure/i.test(s)), 'a Measure step is still listed');
    return c.failures;
  },
};
main(spec, import.meta.url);
