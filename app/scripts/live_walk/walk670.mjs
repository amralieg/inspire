// REQ-670 (Amr: "I did not ask for filter rows by column when I implement use cases"): the Build wizard's Data step offers no row-filter control.
// Usage: [--session <finished run id>] or [--demo <showcase id>] (default kinds-retail). Opens Build MVP on the first use case and walks to the Data step.
import { checks, main } from './rowwalk.mjs';
export const FORBIDDEN = [/filter rows by column/i, /load values/i, /rows? filter/i];
export const spec = {
  id: 'REQ-670', title: 'Build wizard Data step: no "Filter rows by column" control', needs: [],
  route: (a) => (a.session ? `/#/review/${a.session}` : `/#/demo/${a.demo || 'kinds-retail'}/review`),
  async steps(page, a) {
    // The read-only demo has no Build MVP button (it offers Open MVP), so the walk opens a finished run of the App itself.
    if (!a.session) {
      const found = await page.evaluate(async () => { const d = await (await fetch('/api/defaults')).json(); const r = await fetch('/api/inspire/sessions?inspire_database=' + encodeURIComponent(d.inspireDatabase || '') + '&warehouse_id=' + encodeURIComponent(d.warehouseId || '')); const j = await r.json().catch(() => ({})); return (j.sessions || []).map((s) => ({ id: s.session_id, st: s.status || s.state || '' })); });
      a.sessionList = found.slice(0, 5);
      const pick = found.find((s) => /complete|done|finish|success/i.test(s.st)) || found[0];
      if (pick) { a.session = String(pick.id); await page.goto(new URL(page.url()).origin + `/#/review/${a.session}`); }
    }
    await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ state: 'visible', timeout: 60000 }).catch(() => {});
    a.found = { buttons: await page.getByRole('button', { name: /build mvp/i }).count() };
    await page.getByRole('button', { name: /^(Re)?build MVP/i }).first().click({ timeout: 20000 });
    await page.locator('[role=dialog]').waitFor({ state: 'visible', timeout: 30000 });
    await page.locator('[data-wizard-header] ol li').first().waitFor({ state: 'visible', timeout: 30000 });
    const std = page.locator('[data-build-choice="advanced"]');
    if (await std.count()) await std.click().catch(() => {});
    a.steps = await page.locator('[data-wizard-header] ol li').allTextContents();
    const data = page.locator('[data-wizard-header] ol li', { hasText: /Data/ }).first();
    a.hasDataStep = await data.count();
    if (a.hasDataStep) { await data.click({ timeout: 10000 }).catch(() => {}); await page.waitForTimeout(2500); }
    a.dialogText = (await page.locator('[role=dialog]').innerText().catch(() => '')).slice(0, 4000);
    console.log('REQ670 sessions ' + JSON.stringify(a.sessionList));
    console.log('REQ670 ' + JSON.stringify({ steps: a.steps, hasDataStep: a.hasDataStep, found: a.found, text: a.dialogText.slice(0, 600) }));
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.hasDataStep > 0, `the wizard has no Data step: ${JSON.stringify(a.steps)}`);
    for (const re of FORBIDDEN) c.ok(!re.test(a.dialogText || ''), `the Data step shows ${re}`);
    c.ok(/data|table/i.test(a.dialogText || ''), 'the Data step text did not render');
    return c.failures;
  },
};
main(spec, import.meta.url);
