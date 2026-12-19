// REQ-353 part 2: the Implement wizard's Data groups step never offers a column that holds one value as a Grouping choice.
// Usage: --session <finished Discover run id> --uc <use case id> --onevalue col1,col2 (columns that hold one value in the use case's tables, found by SQL).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-353', title: 'Data groups step: no one-value column offered as a Grouping choice', needs: ['session', 'uc', 'onevalue'],
  route: (a) => `/#/build/${a.session}/${a.uc}`,
  async steps(page) {
    // The Build page only lists the use case; the Data groups step lives in the wizard that "Start Use Case MVP with Genie" (or Build custom) opens.
    const open = page.locator('[data-build-custom], button:has-text("Start Use Case MVP with Genie")').first();
    await open.waitFor({ state: 'visible', timeout: 90000 });
    await open.click();
    await page.locator('[data-step-go]').first().waitFor({ timeout: 60000 });
    // Standard (the default build) has no Data groups step (ADVANCED_ONLY_STEPS); the How step's Advanced choice keeps every step.
    await page.locator('[data-build-choice="advanced"]').first().click();
    await page.waitForTimeout(1000);
    const fs = page.locator('[data-scope-part=grouping]');
    for (let i = 0; i < 14 && !(await fs.count()); i++) {
      const go = page.locator('[data-step-go=grouping]');
      if (await go.count()) { await go.first().click().catch(() => {}); await page.waitForTimeout(1500); continue; }
      const next = page.getByRole('button', { name: /^Next/ });
      if (!(await next.count()) || !(await next.first().isEnabled().catch(() => false))) { await page.waitForTimeout(2000); continue; }
      await next.first().click(); await page.waitForTimeout(1500);
    }
  },
  async expect(page, a) {
    const c = checks();
    if (!(await c.visible(page.locator('[data-scope-part=grouping]'), 'Data groups step [data-scope-part=grouping] not shown (the step exists only for a use case whose technique works in groups, kinds.json technique_records "groups": pick e.g. Anomaly Detection or Forecasting, not Regression Analysis)', 30000))) return c.failures;
    const offered = await page.locator('[data-scope-part=grouping] [data-grouping-choice], [data-scope-part=grouping] [data-grouping-combine-column]')
      .evaluateAll((l) => l.map((e) => (e.getAttribute('data-grouping-choice') || e.getAttribute('data-grouping-combine-column') || '').toLowerCase()));
    const text = (await page.locator('[data-scope-part=grouping]').innerText()).toLowerCase();
    console.log(`offered: ${offered.join(',') || '(none)'}`);
    for (const col of String(a.onevalue).toLowerCase().split(',').filter(Boolean)) {
      c.ok(!offered.some((o) => o === col || o.split('+').includes(col)), `one-value column "${col}" is offered as a Grouping choice`);
      const radio = await page.locator(`[data-scope-part=grouping] [data-grouping-choice="${col}"]`).count();
      c.ok(radio === 0, `radio for one-value column "${col}" is shown`);
    }
    c.ok(offered.length > 0 || /nothing|whole|all the data|one group/.test(text), 'Grouping shows neither a choice nor a plain "nothing to group by" text');
    return c.failures;
  },
};
main(spec, import.meta.url);
