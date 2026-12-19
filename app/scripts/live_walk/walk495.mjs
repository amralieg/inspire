// REQ-495: the value wizard review step shows the chosen confidence as a three-step meter (ConfidenceMeter), next to the share caused by the use case.
// Usage: --session <finished run id> --uc <use case title>. Clicks Next to the review step; never presses Accept and save.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
// The meter draws the confidence the user CHOSE, so the walk must choose one: on the step that asks it, tick Medium when none is ticked.
export async function pickConfidence(d) {
  const group = d.getByRole('radiogroup', { name: /How confident are you/ });
  if (!(await group.count()) || !(await group.first().isVisible())) return false;
  if (await group.first().getByRole('radio', { checked: true }).count()) return false;
  await group.first().getByRole('radio', { name: 'Medium' }).check(); return true;
}
export const spec = {
  id: 'REQ-495', title: 'Value wizard review step: confidence meter', needs: ['session', 'uc'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    // scope to the use case's own row (a title click opens the detail drawer, which hides the row's value button)
    const row = page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${a.uc}`, exact: true }) })
      .filter({ has: page.getByRole('button', { name: /^(Calculate value|Edit value)/ }) }).last();
    await row.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
    // the wizard is the dialog that holds the wizard footer; another dialog (value summary, detail drawer) must not be picked
    const any = page.locator('[role=dialog]'); await any.first().waitFor({ timeout: 20000 });
    const rc = any.getByRole('button', { name: /^Recalculate$/ });
    if (await rc.count()) { await rc.first().click(); }
    const d = page.locator('[role=dialog]').filter({ has: page.locator('[data-wizard-footer]') }).first();
    await d.waitFor({ timeout: 30000 });
    for (let i = 0; i < 12; i++) {
      if (await d.locator('[data-confidence-visual]').count()) break;
      const step = (await d.locator('[aria-current=step]').first().innerText().catch(() => '?')).replace(/\s+/g, ' ');
      await pickConfidence(d);
      const next = d.getByRole('button', { name: /^Next$/ });
      try { await next.waitFor({ state: 'visible', timeout: 30000 }); } catch (e) { throw new Error(`no Next button on wizard step "${step}" (iteration ${i})`); }
      for (let k = 0; k < 90 && !(await next.isEnabled()); k++) await page.waitForTimeout(1000);
      if (!(await next.isEnabled())) throw new Error(`Next stays disabled on wizard step "${step}"`);
      await next.click(); await page.waitForTimeout(1500);
    }
  },
  async expect(page) {
    const c = checks(); const d = page.locator('[role=dialog]').filter({ has: page.locator('[data-wizard-footer]') }).first();
    if (!(await c.visible(d.locator('[data-confidence-visual]'), 'confidence meter [data-confidence-visual] not shown on the review step', 30000))) return c.failures;
    const m = d.locator('[data-confidence-visual]').first();
    const level = await m.getAttribute('data-confidence-level');
    c.ok(['low', 'medium', 'high'].includes(level), `bad confidence level ${level}`);
    c.ok(await m.locator('[data-confidence-step]').count() === 3, 'meter does not have three steps');
    const on = await m.locator('[data-confidence-step][data-on]').count();
    c.ok(on === ['low', 'medium', 'high'].indexOf(level) + 1, `lit steps ${on} do not match level ${level}`);
    c.ok(new RegExp(`${level} confidence`, 'i').test(await m.innerText()), 'meter text does not name the level');
    const box = await m.boundingBox(); const vp = page.viewportSize();
    c.ok(box && box.x >= 0 && box.x + box.width <= vp.width, 'meter is cut off at the viewport edge');
    return c.failures;
  },
};
main(spec, import.meta.url);
