// REQ-782: the Value dialog has a "Your adjustments" step before the story where the person adds a named factor (additive or multiplier, percent or whole). Read only: never presses Accept and save. Usage: --session <id>.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
const current = (d) => d.locator('ol[aria-label="Steps"] li[aria-current="step"]').first().innerText().then((t) => t.replace(/^[✓\d\s]+/, '').trim()).catch(() => '');
export const spec = {
  id: 'REQ-782', title: 'Value dialog: Your adjustments step adds a customer factor', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    a.seen = []; a.r = {};
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 90000 });
    await page.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
    const d = page.locator('[role=dialog]'); await d.waitFor({ timeout: 20000 });
    const rc = d.getByRole('button', { name: /^Recalculate$/ });
    if (await rc.count()) { await rc.click(); await page.waitForTimeout(3000); }
    for (let i = 0; i < 12; i++) {
      await d.locator('[data-wizard-loading]').waitFor({ state: 'detached', timeout: 120000 }).catch(() => {});
      const name = await current(d); a.seen.push(name);
      if (/adjustments/i.test(name)) break;
      const next = d.getByRole('button', { name: /^Next$/ });
      if (!(await next.count())) break;
      for (let t = 0; t < 120 && await next.isDisabled(); t++) await page.waitForTimeout(1000);
      if (await next.isDisabled()) break;
      const before = await d.innerText();
      await next.click();
      for (let t = 0; t < 120 && (await d.innerText()) === before; t++) await page.waitForTimeout(1000);
      await page.waitForTimeout(1500);
    }
    const pg = d.locator('[data-wizard-page="adjustments"]');
    a.r.page = await pg.count();
    if (!a.r.page) return;
    a.r.head = (await pg.locator('h3').first().innerText().catch(() => ''));
    await pg.locator('[data-adj-add]').click();
    const row = pg.locator('[data-adjustment-row]').last();
    await row.locator('[data-adj-field="name"]').fill('Walk factor');
    await row.locator('[data-adj-field="how"]').selectOption('pct');
    await row.locator('[data-adj-field="dir"]').selectOption('up');
    await row.locator('[data-adj-field="value"]').fill('10');
    a.r.options = await row.locator('[data-adj-field="how"] option').allInnerTexts();
    for (let t = 0; t < 40; t++) { a.r.amount = (await row.locator('[data-adj-amount]').innerText().catch(() => '')).trim(); if (a.r.amount && !/not counted yet/.test(a.r.amount)) break; await page.waitForTimeout(1000); }
    a.r.summary = await pg.locator('[data-adj-summary]').innerText().catch(() => '');
    a.r.back = await d.locator('[data-wizard-page]').count();
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.seen.some((n) => /adjustments/i.test(n)), `step "Your adjustments" never reached; saw ${a.seen.join(' > ')}`);
    c.ok(a.r.page > 0, 'adjustments page missing');
    c.ok(/Anything you know/.test(a.r.head || ''), `heading: ${a.r.head}`);
    c.ok((a.r.options || []).length === 2, `how options: ${(a.r.options || []).join('|')}`);
    c.ok(/[+-]?\d/.test(a.r.amount || '') && !/not counted/.test(a.r.amount || ''), `factor amount not counted: ${a.r.amount}`);
    c.ok(/Before your adjustments/.test(a.r.summary || ''), `summary: ${a.r.summary}`);
    console.log('REQ-782', JSON.stringify({ seen: a.seen, r: a.r }));
    return c.failures;
  },
};
main(spec, import.meta.url);
