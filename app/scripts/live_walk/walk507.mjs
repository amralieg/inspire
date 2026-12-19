// REQ-507: the Value dialog is an 8-step wizard (Data, Kinds, Each kind, Market and public data, Your adjustments, Over time and cost, Value story, Terms and accept).
// Read only: opens the dialog on the first use case, walks Next through every step and never presses Accept and save.
// Usage: --session <session id> [--uc <use case title>].
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const REQUIRED = ['Data', 'Kinds', 'Over time and cost', 'Value story', 'Terms and accept'];
const current = (d) => d.locator('ol[aria-label="Steps"] li[aria-current="step"]').first().innerText().then((t) => t.replace(/^[✓\d\s]+/, '').trim()).catch(() => '');
export const spec = {
  id: 'REQ-507', title: 'Value dialog: 8-step wizard from record count to approved story', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const log = (a.seen = []);
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    if (a.uc) await page.getByText(a.uc, { exact: true }).first().click();
    await page.locator('[data-use-case-row]').getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
    const d = page.locator('[role=dialog]'); await d.waitFor({ timeout: 20000 });
    const rc = d.getByRole('button', { name: /^Recalculate$/ });
    if (await rc.count()) { await rc.click(); await page.waitForTimeout(3000); }
    for (let i = 0; i < 14; i++) {
      await d.locator('[data-wizard-loading]').waitFor({ state: 'detached', timeout: 120000 }).catch(() => {});
      const name = await current(d);
      const dataPage = await d.locator('[data-wizard-page="data"]').count();
      log.push({ name, text: (await d.innerText()).replace(/\n+/g, ' / ').slice(0, 400), countLine: dataPage ? await d.locator('[data-wizard-page="data"]').innerText().catch(() => '') : '', story: await d.locator('[data-story-numbers]').count(), accept: await d.getByRole('button', { name: /^Accept and save$/ }).count() });
      const next = d.getByRole('button', { name: /^Next$/ });
      if (!(await next.count())) break;
      await next.waitFor({ state: 'visible', timeout: 20000 });
      for (let t = 0; t < 120 && await next.isDisabled(); t++) await page.waitForTimeout(1000);
      if (await next.isDisabled()) break;
      const before = await d.innerText();
      await next.click();
      // The plan is asked when Data is left: wait until the dialog shows the next page (its text changes), so no page is clicked past unseen.
      for (let t = 0; t < 120 && (await d.innerText()) === before; t++) await page.waitForTimeout(1000);
      await page.waitForTimeout(1500);
    }
  },
  async expect(page, a) {
    const c = checks(); const seen = a.seen || []; const names = seen.map((s) => s.name);
    c.ok(await page.locator('[role=dialog]').count() > 0, 'Value dialog not open');
    for (const n of REQUIRED) c.ok(names.includes(n), `step "${n}" never reached; saw ${names.join(' > ') || 'none'}`);
    const first = seen[0];
    c.ok(first && /\d/.test(first.countLine) && /record|row|order|customer/i.test(first.countLine), 'Data step does not say how many records were found');
    c.ok(first && /all|filter|last 12/i.test(first.countLine), 'Data step does not offer all data or a filter');
    c.ok(seen.some((s) => s.name === 'Value story' && s.story > 0), 'Value story step has no "Every number behind the story"');
    c.ok(seen.some((s) => s.name === 'Terms and accept' && s.accept > 0), 'last step has no Accept and save button');
    return c.failures;
  },
};
main(spec, import.meta.url);
