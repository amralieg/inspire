// REQ-1533: the Value dialog on a run the signed-in person did not launch: Plan cases (POST value/case-plan) answers, never 403.
// Usage: --session <run id>. Opens the first Calculate/Edit value button, steps the dialog, records every value/* response.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const spec = {
  id: 'REQ-1533', title: 'Value dialog on a shared run: case-plan gives no 403', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    a.responses = [];
    page.on('response', (r) => { const p = new URL(r.url()).pathname; if (/\/api\/inspire\//.test(p) && !/sessions|defaults/.test(p)) a.responses.push(`${r.status()} ${r.request().method()} ${p}`); });
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    await page.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
    const d = page.locator('[role=dialog]'); await d.waitFor({ timeout: 20000 });
    for (let i = 0; i < 4; i++) {
      await page.waitForTimeout(6000);
      if (a.responses.some((x) => /case-plan/.test(x))) break;
      const dump = await d.evaluate((e) => ({ text: e.innerText.slice(0, 700), buttons: [...e.querySelectorAll('button')].map((b) => `${b.innerText.trim().slice(0, 30)}${b.disabled ? '(disabled)' : ''}`) })).catch(() => ({}));
      console.log('DIALOG', i, JSON.stringify(dump));
      const rec = d.getByRole('radio', { name: /Recommended/ }).or(d.getByText(/^Recommended/)).first();
      if (await rec.count()) await rec.click().catch(() => {});
      const next = d.getByRole('button', { name: /^(Recalculate|Next|Plan cases|Plan|Calculate now|Continue|Calculate)/ }).locator('visible=true').first();
      if (await next.count()) {
        // REQ-1533: 'Calculate now' stays disabled while go/inspire reads the data or counts the scope; wait up to 30s instead of skipping the click.
        const t0 = Date.now(); let on = false;
        while (Date.now() - t0 < 30000 && !(on = await next.isEnabled().catch(() => false))) await page.waitForTimeout(500);
        if (on) await next.click().catch(() => {});
        else {
          a.stuck = { waitedMs: Date.now() - t0, dom: await d.evaluate((e) => e.innerText.slice(0, 1500)).catch(() => ''), requests: a.responses.slice() };
          console.log('CALC_DISABLED_30S', JSON.stringify(a.stuck));
        }
      }
    }
    await page.waitForTimeout(5000);
  },
  async expect(page, a) {
    const c = checks();
    console.log('VALUE_RESPONSES', JSON.stringify(a.responses));
    c.ok(!a.stuck, `'Calculate now' stayed disabled for 30s after the scope pick (App defect): ${JSON.stringify(a.stuck || {})}`);
    c.ok(a.responses.some((x) => /POST \/api\/inspire\/value\/case-plan/.test(x)), 'no POST value/case-plan was made: the dialog never reached Plan cases');
    c.ok(!a.responses.some((x) => x.startsWith('403')), `a value route answered 403: ${a.responses.join(', ')}`);
    c.ok(a.responses.filter((x) => /case-plan/.test(x)).every((x) => x.startsWith('200')), `case-plan not 200: ${a.responses.join(', ')}`);
    c.ok(await page.locator('[role=dialog] [role=alert]').count() === 0, 'dialog shows an error alert');
    return c.failures;
  },
};
main(spec, import.meta.url);
