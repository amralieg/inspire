// REQ-780 / REQ-782 live walk, read only (never presses Accept and save).
// 780: no ROI box on the Results header, the review page or any value wizard page.
// 782: the wizard has a "Your adjustments" step; adding a factor (name, amount, raises) shows its amount and the before -> after summary from the server.
// Usage: --session <session id> [--uc <use case title>].
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
const current = (d) => d.locator('ol[aria-label="Steps"] li[aria-current="step"]').first().innerText().then((t) => t.replace(/^[✓\d\s]+/, '').trim()).catch(() => '');
const ROI = /\bROI\b|return on investment/i;
export const spec = {
  id: 'REQ-780', title: 'No ROI box anywhere; value wizard step Your adjustments adds a factor', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const r = (a.r = { roiPages: [], steps: [], adj: null });
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    if ((await page.locator('body').innerText()).match(ROI)) r.roiPages.push('review');
    await page.locator('[data-use-case-row]').getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
    const d = page.locator('[role=dialog]'); await d.waitFor({ timeout: 20000 });
    const recalc = d.getByRole('button', { name: /^Recalculate$/ });
    if (await recalc.count()) await recalc.click();
    await d.locator('ol[aria-label="Steps"]').first().waitFor({ timeout: 60000 });
    const wait = () => d.locator('[data-wizard-loading]').waitFor({ state: 'detached', timeout: 120000 }).catch(() => {});
    const advance = async () => {
      const next = d.getByRole('button', { name: /^Next$/ });
      if (!(await next.count())) return false;
      for (let t = 0; t < 120 && await next.isDisabled(); t++) await page.waitForTimeout(1000);
      if (await next.isDisabled()) return false;
      const before = await d.innerText(); await next.click();
      for (let t = 0; t < 120 && (await d.innerText()) === before; t++) await page.waitForTimeout(1000);
      await page.waitForTimeout(1500); return true;
    };
    for (let i = 0; i < 20; i++) {
      await wait();
      const name = await current(d); r.steps.push(name);
      if (ROI.test(await d.innerText())) r.roiPages.push(name);
      if (name === 'Your adjustments') {
        await d.locator('[data-adj-add]').click();
        const row = d.locator('[data-adjustment-row]').first(); await row.waitFor({ timeout: 10000 });
        await row.locator('[data-adj-field="name"]').fill('Walk contract');
        await row.locator('[data-adj-field="how"]').selectOption('amt');
        await row.locator('[data-adj-field="dir"]').selectOption('up');
        await row.locator('[data-adj-field="value"]').fill('40000');
        await wait(); await page.waitForTimeout(4000);
        r.adj = {
          rows: await d.locator('[data-adjustment-row]').count(),
          amount: await d.locator('[data-adj-amount]').first().innerText().catch(() => ''),
          summary: await d.locator('[data-adj-summary]').first().innerText().catch(() => ''),
        };
        if (a.out) await page.screenshot({ path: `${a.out}/shots/REQ-782_adjustments_${page.viewportSize().width}.png` }).catch(() => {});
        await row.locator('[data-adj-remove]').click().catch(() => {});
        break;
      }
      if (!(await advance())) break;
    }
    if (a.out) await page.screenshot({ path: `${a.out}/shots/REQ-780_wizard_${page.viewportSize().width}.png` }).catch(() => {});
  },
  async expect(page, a) {
    const c = checks(); const r = a.r || { roiPages: [], steps: [] };
    c.ok(!r.roiPages.length, `ROI text shown on: ${r.roiPages.join(', ')}`);
    c.ok(r.steps.includes('Your adjustments'), `no Your adjustments step; steps seen: ${r.steps.join(' > ')}`);
    if (r.adj) {
      c.ok(r.adj.rows === 1, `adjustment rows ${r.adj.rows}, expected 1`);
      c.ok(/\+\s*\S*40/.test(r.adj.amount), `row amount not +40K: "${r.adj.amount}"`);
      c.ok(/Before your adjustments.*after/i.test(r.adj.summary), `no before -> after summary: "${r.adj.summary}"`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
