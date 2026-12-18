// REQ-096: every start-page run card shows its value at stake, or "Not calculated" where the run has none.
// Usage: no args. Opens Get Started, expands older runs, and checks each real run card carries exactly one value line.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-096', title: 'Start page run cards show value at stake or Not calculated', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    a.defaults = await page.evaluate(() => fetch('/api/defaults').then((r) => r.json()).then((d) => ({ skip: d.envSkipsSetupWizard, wh: !!d.warehouseId, db: !!d.inspireDatabase, ver: d.agentVersion })));
    a.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[href]')].map((e) => e.src || e.href).filter((u) => /assets\//.test(u)).map((u) => u.split('/').pop()));
    console.log('DEFAULTS ' + JSON.stringify(a.defaults) + ' ASSETS ' + JSON.stringify(a.assets));
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click({ timeout: 20000 });
    await page.waitForTimeout(6000);
    const more = page.getByRole('button', { name: /Show \d+ more run/ });
    if (await more.count()) await more.first().click().catch(() => {});
    await page.waitForTimeout(1000);
    a.cards = await page.locator('[data-run]:not([data-run="demo"])').evaluateAll((els) => els.map((el) => ({
      id: el.getAttribute('data-run'), lines: el.querySelectorAll('[data-run-value]').length,
      state: el.querySelector('[data-run-value-state]')?.innerText.trim() || (el.querySelector('[data-run-value-total]') ? 'value' : ''),
    })));
    console.log('RUN CARDS ' + JSON.stringify(a.cards));
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.defaults && a.defaults.skip === true && a.defaults.wh && a.defaults.db, `setup wizard not skipped: ${JSON.stringify(a.defaults)}`);
    c.ok((a.cards || []).every((r) => r.state !== '-' && !/^running$/i.test(r.state)), `a run card shows a dash or running: ${JSON.stringify(a.cards)}`);
    c.ok((a.cards || []).length > 0, 'no run cards on the start page (nothing to check)');
    c.ok((a.cards || []).every((r) => r.lines === 1 && r.state), `a run card lacks one value line: ${JSON.stringify(a.cards)}`);
    c.ok(await page.locator('[role=alert]').count() === 0, 'an error alert is shown');
    return c.failures;
  },
};
main(spec, import.meta.url);
