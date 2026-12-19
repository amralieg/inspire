// REQ-655: the last value wizard step keeps Accept and save in the same footer position as Next and Back.
// Read only: opens the dialog on the first use case, presses Next through every page, records the footer buttons' y on each page, never presses Accept and save.
// Usage: --session <session id> [--uc <use case title>].
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
const current = (d) => d.locator('ol[aria-label="Steps"] li[aria-current="step"]').first().innerText().then((t) => t.replace(/^[✓\d\s]+/, '').trim()).catch(() => '');
const box = async (loc) => (await loc.count()) ? loc.first().boundingBox() : null;
export const spec = {
  id: 'REQ-655', title: 'Value wizard: Accept and save on the last step sits at the same footer y as Next and Back', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const log = (a.seen = []);
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    if (a.uc) await page.getByText(a.uc, { exact: true }).first().click();
    await page.locator('[data-use-case-row]').getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
    const d = page.locator('[role=dialog]'); await d.waitFor({ timeout: 20000 });
    const recalc = d.getByRole('button', { name: /^Recalculate$/ });
    if (await recalc.count()) await recalc.click();
    await d.locator('ol[aria-label="Steps"]').first().waitFor({ timeout: 60000 });
    for (let i = 0; i < 16; i++) {
      await d.locator('[data-wizard-loading]').waitFor({ state: 'detached', timeout: 120000 }).catch(() => {});
      const footer = d.locator('[data-wizard-footer]');
      const next = await box(footer.getByRole('button', { name: /^Next$/ }));
      const accept = await box(footer.getByRole('button', { name: /^Accept and save$/ }));
      const back = await box(footer.getByRole('button', { name: /^Back$/ }));
      const primary = next || accept;
      log.push({ name: await current(d), primary: primary && Math.round(primary.y), kind: next ? 'Next' : accept ? 'Accept and save' : 'none', back: back && Math.round(back.y), bottom: primary && Math.round(primary.y + primary.height), accept: !!accept, bodyAccept: await d.locator('[data-wizard-body] button').filter({ hasText: 'Accept and save' }).count() });
      const nx = d.getByRole('button', { name: /^Next$/ });
      if (!(await nx.count())) break;
      await nx.waitFor({ state: 'visible', timeout: 20000 });
      for (let t = 0; t < 120 && await nx.isDisabled(); t++) await page.waitForTimeout(1000);
      if (await nx.isDisabled()) break;
      const before = await d.innerText();
      await nx.click();
      for (let t = 0; t < 120 && (await d.innerText()) === before; t++) await page.waitForTimeout(1000);
      await page.waitForTimeout(1500);
    }
  },
  async expect(page, a) {
    const c = checks(); const seen = a.seen || [];
    const h = page.viewportSize().height;
    c.ok(seen.length >= 3, `too few pages seen: ${JSON.stringify(seen)}`);
    const last = seen.at(-1);
    c.ok(last && last.accept, `last page has no Accept and save in the footer: ${JSON.stringify(last)}`);
    c.ok(seen.every((s) => s.primary !== null), `a page has no footer action: ${JSON.stringify(seen)}`);
    const ys = seen.map((s) => s.primary).filter((y) => y !== null);
    c.ok(ys.length && Math.max(...ys) - Math.min(...ys) <= 2, `footer action y differs between pages: ${JSON.stringify(seen.map((s) => [s.name, s.kind, s.primary]))}`);
    c.ok(!last || last.back === null || Math.abs(last.back - last.primary) <= 6, `Accept and save not on the Back row: back y ${last && last.back} vs ${last && last.primary}`);
    c.ok(seen.every((s) => s.bottom === null || s.bottom <= h), `footer action off screen at height ${h}`);
    c.ok(seen.every((s) => !s.bodyAccept), 'a second Accept and save sits in the body');
    return c.failures;
  },
};
main(spec, import.meta.url);
