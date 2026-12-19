// REQ-544: the Value dialog in five steps: Data (record count and filter), Kinds, one page per kind with a big kind title, Value story, Terms and accept.
// Read only: opens the dialog on the first use case, presses Next through every page, never presses Accept and save.
// Usage: --session <session id> [--uc <use case title>].
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const REQUIRED = ['Data', 'Kinds', 'Value story', 'Terms and accept'];
const current = (d) => d.locator('ol[aria-label="Steps"] li[aria-current="step"]').first().innerText().then((t) => t.replace(/^[✓\d\s]+/, '').trim()).catch(() => '');
export const spec = {
  id: 'REQ-544', title: 'Value dialog: Data, Kinds, a page per kind with a big title, Value story, Terms and accept', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const log = (a.seen = []);
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    if (a.uc) await page.getByText(a.uc, { exact: true }).first().click();
    await page.locator('[data-use-case-row]').getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
    const d = page.locator('[role=dialog]'); await d.waitFor({ timeout: 20000 });
    // A calculated use case opens the Edit panel (REQ-771) first; Recalculate only opens the five-step dialog, nothing is saved.
    const recalc = d.getByRole('button', { name: /^Recalculate$/ });
    if (await recalc.count()) { await recalc.click(); }
    await d.locator('ol[aria-label="Steps"]').first().waitFor({ timeout: 60000 });
    for (let i = 0; i < 16; i++) {
      await d.locator('[data-wizard-loading]').waitFor({ state: 'detached', timeout: 120000 }).catch(() => {});
      const name = await current(d);
      const kt = d.locator('[data-kind-title]');
      const big = await kt.count() ? await kt.first().evaluate((e) => ({ text: e.textContent.trim(), px: parseFloat(getComputedStyle(e).fontSize), visible: e.getBoundingClientRect().height > 0 })) : null;
      if (big && a.out && !a.shotKind) { a.shotKind = true; await page.screenshot({ path: `${a.out}/shots/REQ-544_kindpage_${page.viewportSize().width}.png` }).catch(() => {}); }
      log.push({ name, kindTitle: big, count: await d.locator('[data-scope-facts]').count(), filter: await d.locator('[data-scope-choice="filter"]').count(), story: await d.locator('[data-story-numbers]').count(), accept: await d.getByRole('button', { name: /^Accept and save$/ }).count(), text: (await d.innerText()).replace(/\n+/g, ' / ').slice(0, 300) });
      const next = d.getByRole('button', { name: /^Next$/ });
      if (!(await next.count())) break;
      await next.waitFor({ state: 'visible', timeout: 20000 });
      for (let t = 0; t < 120 && await next.isDisabled(); t++) await page.waitForTimeout(1000);
      if (await next.isDisabled()) break;
      const before = await d.innerText();
      await next.click();
      for (let t = 0; t < 120 && (await d.innerText()) === before; t++) await page.waitForTimeout(1000);
      await page.waitForTimeout(1500);
    }
  },
  async expect(page, a) {
    const c = checks(); const seen = a.seen || []; const names = seen.map((s) => s.name);
    c.ok(await page.locator('[role=dialog]').count() > 0, 'Value dialog not open');
    for (const n of REQUIRED) c.ok(names.includes(n), `step "${n}" never reached; saw ${names.join(' > ') || 'none'}`);
    c.ok(seen.some((s) => s.name === 'Data' && s.count > 0 && s.filter > 0), 'Data step lacks the record count or the filter choice');
    const kinds = seen.filter((s) => s.kindTitle);
    c.ok(kinds.length > 0, 'no per-kind page with a kind title');
    c.ok(kinds.every((s) => s.kindTitle.visible && s.kindTitle.px >= 20), `kind title not big and visible: ${JSON.stringify(kinds.map((s) => s.kindTitle))}`);
    c.ok(seen.some((s) => s.name === 'Value story' && s.story > 0), 'Value story step has no numbers');
    c.ok(seen.some((s) => s.name === 'Terms and accept' && s.accept > 0), 'last step has no Accept and save button');
    return c.failures;
  },
};
main(spec, import.meta.url);
