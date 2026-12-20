// REQ-121 (same behaviour as REQ-097): a finished run's Documents panel never refuses with "Open the artifacts folder..." and lists the run's strategy document.
// Usage: --session <finished run id>. Both screens (1440x900, 1280x800) via rowwalk, served assets recorded per row.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-121', title: 'Finished run: strategy document listed, no "open the artifacts folder" refusal', needs: ['session'],
  route: (a) => `/?view=overview#/review/${a.session}`,
  async steps(page, a) {
    // same path as journey_docs openOverview: open the run, Overview tab, Documents panel
    const { APP, settle } = await import('./walklib.mjs');
    const { UC_SELECT } = await import('./walkpick.mjs');
    await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ state: 'visible', timeout: 60000 });
    await page.getByRole('tab', { name: /^Overview/ }).first().click(); await settle(page, 2000);
    await page.locator('[data-overview-panel=documents]').click(); await settle(page, 3000);
    await page.locator('[data-overview-documents]').first().waitFor({ state: 'visible', timeout: 60000 });
    await page.waitForTimeout(8000);
    a.body = await page.locator('body').innerText();
    a.files = await page.locator('[data-doc-file]').evaluateAll((l) => l.map((x) => x.dataset.docFile));
    a.disabledGenerate = await page.locator('button[disabled]').evaluateAll((l) => l.map((x) => x.innerText.trim()).filter((t) => /generate|strategy/i.test(t)));
    console.log('FILES ' + JSON.stringify(a.files) + ' DISABLED ' + JSON.stringify(a.disabledGenerate));
  },
  async expect(page, a) {
    const c = checks();
    c.ok(!/Open the artifacts folder so Inspire can see/i.test(a.body || ''), 'the refusal "Open the artifacts folder so Inspire can see this session\'s catalog" is shown');
    c.ok((a.files || []).some((f) => /strateg/i.test(f) && /\.pdf$/i.test(f)), `no strategy PDF listed: ${JSON.stringify(a.files)}`);
    c.ok((a.disabledGenerate || []).length === 0, `a Generate or strategy button is disabled: ${JSON.stringify(a.disabledGenerate)}`);
    c.ok(await page.locator('[data-strategy-doc-failed]').count() === 0, 'the strategy document could not be saved');
    return c.failures;
  },
};
main(spec, import.meta.url);
