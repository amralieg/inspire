// REQ-451: every number input in the Value dialog shows its unit ($ or currency, hours, count noun, %).
// Usage: --session <run id> --uc <use case title>. Steps: open the Value dialog on the use case, press Next to the Value story parameters page, open its folds.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const spec = {
  id: 'REQ-451', title: 'Value dialog: every number input has a unit beside it', needs: ['session', 'uc'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    // The use case drawer is also a role=dialog (behind the modal): scope to the dialog that holds the wizard, and press its own footer buttons (data-wizard-footer), never a covered drawer button.
    const d = page.locator('[role=dialog]').filter({ has: page.locator('[data-wizard-page]') }).last();
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    await page.getByText(a.uc, { exact: true }).first().click();
    // The use case drawer is open: its value box opens the wizard with Calculate again (a valued row) or Calculate value; the list row's own buttons sit under the drawer.
    const open = page.locator('[data-value-calculate-again]').or(page.getByRole('button', { name: /^(Calculate again|Calculate value)/ }));
    await open.last().click({ timeout: 30000 });
    await d.waitFor({ timeout: 20000 });
    const params = d.locator('[data-wizard-page="story:params"]');
    // The parameters page sits in the Value story page's collapsed "Every number behind the story" fold; stop paging once that fold exists.
    const fold = d.locator('details[data-story-numbers]');
    // Page by the data-wizard-page marker (as the UI tests' goTo does): settle on a page, stop at the Value story page (story:draft), else press Next and wait for the marker to change. A fixed wait paged past the story page.
    const marker = d.locator('[data-wizard-page]').first();
    // The dialog reopens where the saved value left off (often Terms and accept, past the story), so steer by the stepper: Back when past Value story, Next when before it.
    const stepIdx = () => d.locator('ol[aria-label="Steps"] li').evaluateAll((lis) => ({ at: lis.findIndex((l) => l.getAttribute('aria-current') === 'step'), story: lis.findIndex((l) => /Value story/.test(l.textContent || '')) }));
    for (let i = 0; i < 24; i++) {
      await marker.waitFor({ timeout: 120000 });
      const at = await marker.getAttribute('data-wizard-page');
      if (await d.locator('[data-wizard-page="story:draft"]').count()) break;
      const { at: cur, story } = await stepIdx();
      const foot = d.locator('[data-wizard-footer]');
      const calc = foot.getByRole('button', { name: /^Calculate now$/ });
      // Calculate now saves and jumps to Terms (CalculateValueDialog save()): press it only when Next is not usable yet, never when Next works (that looped Terms/economics).
      const nextBtn = foot.getByRole('button', { name: /^Next$/ }).first();
      if (cur < story && await nextBtn.count() && !(await nextBtn.isEnabled()) && await calc.count() && await calc.first().isEnabled()) await calc.first().click();
      console.log('PAGE', i, at, 'step', cur, 'story', story);
      // Past the story (the dialog reopens on Terms): Back lands on Kinds, whose Next stays disabled until the plan loads and the dialog then jumps back to Terms. Jump with the formula bar's Edit on "Over 3 years" (economics step), whose Next is the Value story page.
      const eco = d.locator('[data-formula-edit][data-edit-step="economics"]');
      if (cur > story && await eco.count()) { await eco.first().click({ timeout: 15000 }).catch((e) => console.log('ECOFAIL', String(e.message).slice(0, 300))); await page.waitForTimeout(1500); continue; }
      const nav = foot.getByRole('button', { name: cur > story ? /^Back$/ : /^Next$/ }).first();
      await nav.waitFor({ state: 'visible', timeout: 120000 });
      await page.waitForFunction((el) => !el.disabled, await nav.elementHandle(), { timeout: 120000 }).catch(() => {});
      // The saved value can load after the first read and move the dialog (Kinds to Terms) while Next is disabled: a failed press re-reads the stepper and steers again instead of aborting.
      const pressed = await nav.click({ timeout: 15000 }).then(() => true, (e) => { console.log('CLICKFAIL', String(e.message).slice(0, 600)); return false; });
      if (!pressed) continue;
      await page.waitForFunction((p) => { const e = document.querySelector('[role=dialog] [data-wizard-page]'); return document.querySelector('[role=dialog] [role=alert]') || (e && e.getAttribute('data-wizard-page') !== p); }, at, { timeout: 120000 });
    }
    await fold.first().waitFor({ state: 'attached', timeout: 30000 });
    await fold.first().evaluate((el) => { el.open = true; });
    await params.waitFor({ timeout: 30000 });
    for (const f of await params.locator('[aria-expanded=false]').all()) await f.click().catch(() => {});
    await page.waitForTimeout(1000);
  },
  async expect(page) {
    const c = checks(); const d = page.locator('[role=dialog] [data-wizard-page="story:params"]');
    if (!(await c.visible(d, 'story parameters page not shown'))) return c.failures;
    const rows = await d.locator('li[data-param]').evaluateAll((lis) => lis.map((li) => ({ id: li.getAttribute('data-param'), inputs: li.querySelectorAll('input[type=number]').length,
      unit: (li.querySelector('[data-param-unit]')?.textContent || '').trim() })).filter((r) => r.inputs > 0));
    console.log('UNITS', JSON.stringify(rows));
    c.ok(rows.length > 0, 'no number inputs on the parameters page');
    const bare = rows.filter((r) => !r.unit).map((r) => r.id);
    c.ok(!bare.length, `number inputs without a unit: ${bare.join(', ')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
