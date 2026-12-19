// REQ-558: on a use case whose tables hold no date column, the Value wizard moves past Kinds to a value per year: no "no date column" refusal, no error alert, no Retry button.
// Read only: presses Next through every page, never Accept and save. Usage: --session <run id> [--uc <use case title>].
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
const REFUSAL = /(cannot|can.?t|could not|unable to)[^.]{0,40}(value per year|date column)|(needs|requires) a date column/i;
// The shipped fix shows the notice "This table has no date column, so go/inspire assumed its records cover one year": that is the PASS state, not a refusal.
export const isRefusal = (text) => REFUSAL.test(text) && !/assum(ed|ing)|one year/i.test(text);
export const REQUIRED = ['Data', 'Kinds', 'Value story'];
const current = (d) => d.locator('ol[aria-label="Steps"] li[aria-current="step"]').first().innerText().then((t) => t.replace(/^[✓\d\s]+/, '').trim()).catch(() => '');
export const spec = {
  id: 'REQ-558', title: 'Value wizard on a table with no date column: Kinds moves on, no refusal, no Retry', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const seen = (a.seen = []);
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    if (a.uc) await page.getByText(a.uc, { exact: true }).first().click();
    await page.locator('[data-use-case-row]').getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
    const d = page.locator('[role=dialog]'); await d.waitFor({ timeout: 20000 });
    const recalc = d.getByRole('button', { name: /^Recalculate$/ });
    if (await recalc.count()) await recalc.click();
    await d.locator('ol[aria-label="Steps"]').first().waitFor({ timeout: 60000 });
    for (let i = 0; i < 16; i++) {
      await d.locator('[data-wizard-loading]').waitFor({ state: 'detached', timeout: 120000 }).catch(() => {});
      const name = await current(d); const text = await d.innerText();
      seen.push({ name, refusal: isRefusal(text), alerts: await d.locator('[role=alert]').count(), retry: await d.getByRole('button', { name: /^Retry/ }).count(), text: (() => { const t = text.replace(/\n+/g, ' / '); const i = t.search(REFUSAL); return t.slice(Math.max(0, i - 120), Math.max(0, i - 120) + 300); })() });
      if (name === 'Kinds' && a.out && !a.shotKinds) { a.shotKinds = true; await page.screenshot({ path: `${a.out}/shots/REQ-558_kinds_${page.viewportSize().width}.png` }).catch(() => {}); }
      const next = d.getByRole('button', { name: /^Next$/ });
      if (!(await next.count())) break;
      for (let t = 0; t < 120 && await next.isDisabled(); t++) await page.waitForTimeout(1000);
      if (await next.isDisabled()) break;
      await next.click(); await page.waitForTimeout(2500);
    }
  },
  async expect(page, a) {
    const c = checks(); const seen = a.seen || []; const names = seen.map((s) => s.name);
    c.ok(await page.locator('[role=dialog]').count() > 0, 'Value dialog not open');
    for (const n of REQUIRED) c.ok(names.includes(n), `step "${n}" never reached; saw ${names.join(' > ') || 'none'}`);
    c.ok(!seen.some((s) => s.refusal), `a page shows the no-date refusal: ${seen.filter((s) => s.refusal).map((s) => s.text).join(' | ').slice(0, 300)}`);
    c.ok(!seen.some((s) => s.alerts > 0), 'a page shows an error alert');
    c.ok(!seen.some((s) => s.retry > 0), 'a page offers Retry');
    return c.failures;
  },
};
if (process.argv[1] === new URL(import.meta.url).pathname) main(spec, import.meta.url);
