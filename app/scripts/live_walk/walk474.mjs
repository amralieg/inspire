// REQ-474 walk: the Value dialog shows the AI's likely value on the Kinds page ("Likely value (AI): ...") and, when the AI judges the
// use case macro-sensitive, an Economic trend factor with an Include box (unticked) on the Factors step; ticking it re-previews.
// Usage: --session <run id> [--uc <use case title; default the first sales-like one> whose value the AI can estimate>. Missing line or box is FAIL (a use case with no trend shows
// neither, so pick one that is macro-sensitive, e.g. sales).
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const LIKELY = /^Likely value \(AI\): .*\d/;
export const spec = {
  id: 'REQ-474', title: 'Value dialog: AI likely value and Economic trend factor', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    // diagnose: record whether the case-plan answer carried a likely value and factors (the walk fails when the plan is the saved one, which has neither)
    page.on('response', async (r) => {
      if (!r.url().includes('/api/inspire/value/case-plan')) return;
      const b = await r.json().catch(() => null);
      console.log('CASE-PLAN ' + r.status() + ' likely_value=' + JSON.stringify(b?.plan?.likely_value ?? null) + ' economic_factors=' + (b?.plan?.economic_factors || []).length + ' skipped=' + !!b?.skipped);
    });
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    if (!a.uc) { // no --uc: list the titles from the row checkboxes ("Select <title>") and take the first sales-like one, else the first
      const names = await page.getByRole('checkbox', { name: UC_SELECT }).evaluateAll((es) => es.map((e) => (e.getAttribute('aria-label') || '').replace(/^Select /, '')));
      console.log('USE CASE TITLES: ' + JSON.stringify(names));
      a.uc = names.find((n) => /sales|revenue|demand|pric|forecast/i.test(n)) || names[0];
    }
    console.log('USE CASE PICKED: ' + a.uc);
    await page.getByText(a.uc, { exact: true }).first().click();
    // a valued use case shows "Calculate again" (data-value-calculate-again) on its value box; an unvalued one a Calculate value button; "Edit value" is the small edit panel, not the wizard
    await page.locator('[data-value-calculate-again], button:text-matches("^Calculate value")').first().click();
    const d = page.locator('[role=dialog]').filter({ has: page.locator('[data-wizard-page]') }).first();
    await d.waitFor({ timeout: 20000 });
    // an already-valued use case reopens on its last page (terms), so go Back to Kinds first, then Next if the dialog opened on an earlier page
    for (let i = 0; i < 12 && !(await d.locator('[data-wizard-page=kinds]').count()); i++) {
      const back = d.getByRole('button', { name: /^Back/ }).first();
      const onEarly = await d.locator('[data-wizard-page=data]').count();
      await (onEarly ? d.getByRole('button', { name: /^Next/ }) : back).first().click().catch(() => {}); await page.waitForTimeout(2500);
    }
    a._likely = (await d.locator('[data-likely-value]').first().innerText({ timeout: 20000 }).catch(() => '')).trim();
    for (let i = 0; i < 10 && !(await d.locator('[data-factor]').count()); i++) { await d.getByRole('button', { name: /^Next/ }).first().click().catch(() => {}); await page.waitForTimeout(2500); }
    // FX-97: the AI names its own market and customer factors (the old single "Economic trend" is one of them only for an old stored plan), so take the first factor, whatever its label
    a._page = await d.locator('[data-wizard-page]').first().getAttribute('data-wizard-page').catch(() => '');
    a._labels = await d.locator('[data-factor]').evaluateAll((es) => es.map((e) => e.getAttribute('aria-label')));
    console.log('FACTORS ON PAGE ' + a._page + ': ' + JSON.stringify(a._labels));
    const f = d.locator('[data-factor]').first();
    a._trend = await f.count();
    if (a._trend) {
      const box = f.getByRole('checkbox', { name: /Include/ });
      a._unticked = !(await box.isChecked());
      await box.check();
      a._ticked = await box.isChecked();
      await d.locator('[data-preview-state="ready"]').waitFor({ timeout: 30000 }).catch(() => {});
    }
  },
  async expect(page, a) {
    const c = checks();
    c.ok(LIKELY.test(a._likely || ''), `no "Likely value (AI): <amount>" line on the Kinds page (saw "${a._likely || ''}")`);
    c.ok(a._trend > 0, `no market or customer factor on the Factors step (page "${a._page}")`);
    if (a._trend) { c.ok(a._unticked, 'the first factor started ticked (must start unticked)'); c.ok(a._ticked, 'Include box did not tick'); }
    return c.failures;
  },
};
main(spec, import.meta.url);
