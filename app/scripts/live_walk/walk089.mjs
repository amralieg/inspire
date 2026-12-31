// REQ-089: the wizard's Review & build step asks Measure impact as two decisions (target KPI, hold-back), one at a time, radios not on one line, inputs visible; no step before it has a Measure impact section.
// Usage: --session <session id with use cases> (opens the first use case's custom build).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-089', title: 'Review & build: Measure impact is two decisions, one at a time; no separate one on earlier steps', needs: ['session'],
  route: (a) => `/#/build/${a.session}`,
  async steps(page, a) {
    // An unbuilt use case offers "Start Use Case MVP with Genie"; "Build custom" exists only beside a live MVP's next steps. Either opens the wizard.
    const btn = page.locator('[data-build-custom], button:has-text("Start Use Case MVP with Genie")').first();
    await btn.waitFor({ state: 'visible', timeout: 90000 });
    await btn.click();
    await page.locator('[data-step-go]').first().waitFor({ timeout: 60000 });
    this.stepIds = await page.locator('[data-step-go]').evaluateAll((els) => els.map((e) => e.getAttribute('data-step-go')));
    // Earlier steps: walk each one before Review & build and record any kpi/holdout/impact control.
    this.early = [];
    for (const id of this.stepIds.filter((s) => s !== 'summary')) {
      await page.locator(`[data-step-go="${id}"]`).first().click().catch(() => {});
      await page.waitForTimeout(1200);
      this.early.push({ id, impact: await page.locator('[data-choice="kpi"],[data-choice="holdout"],[data-money-part="kpi"],[data-money-part="holdout"]').count() });
    }
    await page.locator('[data-step-go="summary"]').first().click();
    await page.waitForTimeout(2500);
    // The two decisions live in the "How the MVP measures it" editor. A measured use case shows it on the page; any other opens it from the
    // Value box's Edit (the value dialog, a collapsed <details> on its data page). Open that, then pick the Edit option card (Keep hides it).
    if (!(await page.locator('[data-measure-settings]:visible').count())) {
      // A use case with no value yet has no Edit: its Calculate value box opens the same dialog (REQ-457).
      await page.locator('[data-mvp-value] button:has-text("Edit"), [data-mvp-value] [data-value-calculate]').first().click({ timeout: 30000 }).catch(() => {});
      await page.locator('[data-measure-settings]').first().waitFor({ state: 'visible', timeout: 60000 }).catch(() => {});
    }
    const settings = page.locator('[data-measure-settings]:visible').first();
    if (!(await page.locator('ol[aria-label="Money decisions"]').count())) {
      if (await settings.evaluate((el) => el.tagName === 'DETAILS' && !el.open).catch(() => false)) await settings.locator('summary').click().catch(() => {});
      await settings.locator('[data-option-card="edit"]').first().click().catch(() => {});
      await page.waitForTimeout(1500);
    }
  },
  async expect(page) {
    const c = checks();
    c.ok(this.stepIds.includes('summary'), `no Review & build step in ${this.stepIds}`);
    for (const e of this.early) c.ok(e.impact === 0, `step ${e.id} shows a Measure impact control (${e.impact})`);
    const list = page.locator('ol[aria-label="Money decisions"]');
    if (!(await c.visible(list, 'Money decisions list not shown on Review & build'))) return c.failures;
    c.ok((await list.locator('[data-money-current]').count()) === 1, 'more than one money decision open at once');
    // Walk the decisions with Next until kpi and holdout have each been shown, one at a time.
    const seen = [];
    for (let i = 0; i < 6; i++) {
      const part = await list.locator('[data-money-current] [data-money-part]').first().getAttribute('data-money-part');
      seen.push(part);
      const box = await list.locator('[data-money-current]').first().boundingBox();
      c.ok(box && box.width > 200, `decision ${part} not laid out (width ${box && box.width})`);
      const inputs = await list.locator('[data-money-current] input:visible, [data-money-current] select:visible').count();
      c.ok(inputs > 0, `decision ${part} has no visible input`);
      const radios = await list.locator('[data-money-current] input[type=radio]:visible').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
      if (radios.length > 1) c.ok(new Set(radios).size > 1, `decision ${part}: ${radios.length} radios sit on one line`);
      await page.screenshot({ path: `${process.env.WALK_OUT || '.'}/shots/REQ-089_${part}_${page.viewportSize().width}.png` }).catch(() => {});
      const next = list.locator('[data-money-next]').first();
      if (!(await next.count())) break;
      await next.click(); await page.waitForTimeout(800);
    }
    c.ok(seen.includes('kpi') && seen.includes('holdout'), `decisions seen ${seen}: kpi and holdout both expected`);
    c.ok(new Set(seen).size === seen.length, `a decision repeated: ${seen}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
