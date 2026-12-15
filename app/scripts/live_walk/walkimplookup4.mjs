// C87-IMPL-LOOKUP-FALSE-DENY (REQ-418): the Implement wizard's source-table picker: Change in Advanced on 'Data it reads', Change, type a table the person cannot read, Use this table.
// The note under the field names the person ("You can't read ..."), never "The App can't read ...". Usage: --session <finished session id> --uc <use case id> --denied <c.s.t the walk identity cannot read>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'IMPL-LOOKUP-R03', title: 'Implement source-table search refuses an unreadable table in the person\'s name', needs: ['session', 'uc', 'denied'],
  route: (a) => `/#/build/${a.session}/${a.uc}`,
  async steps(page, a) {
    await page.waitForTimeout(6000);
    // a cold read of the use case can take 20 s+ for the walk identity: wait for the wizard's own loading note to go
    await page.locator('[data-wizard-loading]').waitFor({ state: 'attached', timeout: 30000 }).catch(() => {});
    await page.locator('[data-wizard-loading]').waitFor({ state: 'detached', timeout: 90000 }).catch(() => {});
    a.trail = [];
    const names = async () => (await page.getByRole('button').evaluateAll((l) => l.map((e) => (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 30)).filter(Boolean))).slice(0, 40).join(' | ');
    await page.getByText(a.ucname || 'Match Duplicate Nation Records', { exact: false }).first().click({ timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(3000);
    a.trail.push(await names());
    const dataRow = () => page.locator('button[aria-label="Change Data it reads in Advanced"], button[aria-label="Change Data it reads"]').first();
    const change = page.locator('[data-table] button', { hasText: /^Change$/ }).first();
    for (let i = 0; i < 8 && !(await dataRow().isVisible().catch(() => false)) && !(await change.isVisible().catch(() => false)); i++) {
      const next = page.getByRole('button', { name: /^(Next|Continue|Start|Customize|Implement|Build|Create|Open MVP|Set up|Begin)/i }).first();
      if (!(await next.isVisible().catch(() => false))) break;
      await next.click({ timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(3000);
      a.trail.push(await names());
    }
    // the Data section is folded under "Change in Advanced" on the picked-summary: open it from the "Data it reads" row
    if (!(await change.isVisible().catch(() => false)) && (await dataRow().isVisible().catch(() => false))) {
      await dataRow().click();
      await change.waitFor({ state: 'visible', timeout: 30000 }).catch(() => {});
      a.trail.push(await names());
    }
    a.seen = await change.isVisible().catch(() => false);
    if (!a.seen) { a.page = a.trail.join(' >> '); return; }
    await change.click();
    const input = page.locator('input[aria-label^="Search for another table instead of"]').first();
    await input.fill(a.denied);
    await page.getByRole('button', { name: 'Use this table' }).first().click();
    await page.locator('[data-find-note]').first().waitFor({ timeout: 30000 }).catch(() => {});
    a.note = await page.locator('[data-find-note]').first().innerText().catch(() => '');
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.seen, `the Change button of a source table never showed; page: ${a.page}`);
    if (!a.seen) return c.failures;
    console.log(`NOTE ${a.note}`);
    c.ok(a.note, 'no refusal note shown under the search field');
    c.ok(!/The App can't read/.test(a.note), `the note blames the App: ${a.note}`);
    c.ok(/^You can't read/.test(a.note), `the note does not name the person: ${a.note}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
