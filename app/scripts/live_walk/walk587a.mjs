// REQ-587a: the guided Discover wizard walks Data, Classify tree, Links and on to the Runs plan step, which lists the runs with Runs now / Waits modes (W7).
// Usage: --tables catalog.schema.t1,catalog.schema.t2,... (at least two the walk identity and the App can read). Never launches a run: the walk stops on the Links step (the runSpec screenshot shows it).
import { checks, main } from './rowwalk.mjs';
import { expandSchemaName, tickTables, waitNextEnabled } from './walkpick.mjs';
import { includeExcluded } from './nextGate.mjs';
import { settle } from './walklib.mjs';

const step = (page) => page.locator('[data-wiz-step]').first().getAttribute('data-wiz-step').catch(() => null);
export const spec = {
  id: 'REQ-587a', title: 'Guided Discover wizard reaches the Runs plan step with the planned runs', needs: ['tables'],
  route: () => '/#/home',
  async steps(page, a) {
    const tables = String(a.tables).split(',').filter(Boolean);
    const [cat, sch] = tables[0].split('.');
    const next = async (label) => { const b = page.getByRole('button', { name: 'Next', exact: true }); await waitNextEnabled(page, b, label); await b.click(); await settle(page, 2500); };
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill('Live walk');
    await next('start');
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next('path'); }
    await page.locator('[data-wiz-step=data]').waitFor({ state: 'visible', timeout: 30000 });
    await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    await page.getByRole('button', { name: `Expand ${cat}`, exact: true }).click(); await settle(page, 3000);
    await page.getByRole('button', { name: expandSchemaName(sch) }).click(); await settle(page, 3000);
    await tickTables(page, tables, ''); await settle(page, 3000);
    await next('data');
    await page.locator('[data-wiz-step=tree]').waitFor({ state: 'visible', timeout: 60000 }); await page.waitForTimeout(4000);
    await includeExcluded(page, tables); await settle(page, 1500);
    this.before = await step(page);
    await page.screenshot({ path: `${a.out}/shots/REQ-587a_${a.viewport || page.viewportSize().width}_tree_before_next.png` }).catch(() => {});
    const seen = [this.before];
    for (let i = 0; i < 8; i++) {
      await next('step ' + i); const st = await step(page); seen.push(st);
      if (st === 'runsPlan' || st === 'review' || await page.locator('[data-run-row]').count()) break;
    }
    this.seen = seen;
    const step2 = page.locator('[data-wiz-step=runsPlan], [data-wiz-step=review]');
    await step2.locator('[data-run-row]').first().waitFor({ timeout: 60000 }).catch(() => {});
    this.rows = await step2.locator('[data-run-row]').count();
    this.modes = await step2.locator('[data-run-mode]').allInnerTexts().catch(() => []);
    this.ticked = await step2.locator('[data-run-row] input[type=checkbox]:checked').count().catch(() => -1);
    await page.screenshot({ path: `${a.out}/shots/REQ-587a_${a.viewport || page.viewportSize().width}.png` }).catch(() => {});
    console.log('R587A ' + JSON.stringify({ seen, rows: this.rows, modes: this.modes, ticked: this.ticked }));
  },
  async expect(page) {
    const c = checks();
    c.ok(this.before === 'tree', `not on the table tree step (step=${this.before})`);
    c.ok((this.seen || []).includes('links'), `the Links step was never shown: ${JSON.stringify(this.seen)}`);
    c.ok((this.seen || []).some((x) => x === 'runsPlan' || x === 'review'), `the Runs plan / Review and start step was never reached: ${JSON.stringify(this.seen)}`);
    c.ok(this.rows > 0, 'the Runs plan step lists no runs');
    c.ok(this.modes.length === this.rows && this.modes.every((m) => /Runs now|Waits/i.test(m)), `each run needs a Runs now / Waits mode: ${JSON.stringify(this.modes)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
