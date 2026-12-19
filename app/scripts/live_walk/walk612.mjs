// REQ-612 (Amr row): the wizard Filters step shows Describe focus ("Describe the rows to keep"), Edit by hand (after Find filters) and the independent Advanced row ("Name the use cases for").
// Usage: --tables catalog.schema.t1,catalog.schema.t2 (two readable tables) [--focus "words that match a column's values"; default 'only gold tier customers']. Never reaches Submit.
import { checks, main } from './rowwalk.mjs';
import { tickTables, waitNextEnabled } from './walkpick.mjs';
import { includeExcluded } from './nextGate.mjs';
import { settle } from './walklib.mjs';

const step = (page) => page.locator('[data-wiz-step]').first().getAttribute('data-wiz-step').catch(() => null);
export const spec = {
  id: 'REQ-612', title: 'Wizard Filters step: Describe focus, Edit by hand, Advanced row', needs: ['tables'],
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
    await page.getByRole('button', { name: new RegExp(`Expand .*${sch}$`) }).click(); await settle(page, 3000);
    await tickTables(page, tables, ''); await settle(page, 3000);
    await next('data');
    await page.locator('[data-wiz-step=tree]').waitFor({ state: 'visible', timeout: 60000 }); await page.waitForTimeout(4000);
    await includeExcluded(page, tables); await settle(page, 1500);
    for (let k = 0; k < 8 && (await step(page)) !== 'filters'; k++) await next(`to-filters-${k}`);
    this.reached = await step(page); this.out = a.out; if (a.focus) this.focus = String(a.focus);
    await page.screenshot({ path: `${a.out}/shots/REQ-612_${a.viewport || page.viewportSize().width}_filters.png` }).catch(() => {});
  },
  async expect(page) {
    const a_focus = this.focus || 'only gold tier customers';
    const c = checks();
    c.ok(this.reached === 'filters', `the wizard never reached the Filters step (step=${this.reached})`);
    // The Filters step shows the collapsed "Focus on part of your data" row: open it, then pick the Describe card.
    const focusRow = page.getByRole('button', { name: /Focus on part of your data/ }).first();
    if (await focusRow.count() && (await focusRow.getAttribute('aria-expanded')) !== 'true') { await focusRow.click(); await settle(page, 1500); }
    const describeCard = page.getByText('Describe what to keep', { exact: true }).first();
    if (await describeCard.count()) { await describeCard.click(); await settle(page, 1500); }
    await page.screenshot({ path: `${this.out || '.'}/shots/REQ-612_${page.viewportSize().width}_describe.png` }).catch(() => {});
    await c.visible(page.getByText('Describe the rows to keep'), 'REQ-612: Describe focus ("Describe the rows to keep") missing');
    await c.visible(page.getByText('Name the use cases for'), 'REQ-612: Advanced row "Name the use cases for" missing');
    const ta = page.locator('#describe-focus-text');
    if (await ta.count()) {
      await ta.fill(a_focus);
      const find = page.getByRole('button', { name: /Find filters/ });
      if (await find.count() && await find.first().isEnabled()) { await find.first().click(); await settle(page, 8000); }
      const edit = page.getByRole('button', { name: 'Edit by hand' }).first();
      const none = page.locator('[data-focus-none]');
      await edit.or(none).or(page.getByText(/could not propose filters/)).first().waitFor({ state: 'visible', timeout: 90000 }).catch(() => {});
      await page.screenshot({ path: `${this.out || '.'}/shots/REQ-612_${page.viewportSize().width}_found.png` }).catch(() => {});
      const state = (await edit.count()) ? 'found' : (await none.count()) ? 'none (no column matches the words)' : 'error or still busy';
      c.ok(state === 'found', `REQ-612: "Edit by hand" did not appear after Find filters; Describe focus state=${state}`);
    } else c.ok(false, 'REQ-612: describe-focus textarea missing');
    return c.failures;
  },
};
main(spec, import.meta.url);
