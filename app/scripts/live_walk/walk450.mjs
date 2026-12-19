// REQ-450 (Amr: "when change the slider number change AFTER I leave it not while I move it"): in the value dialog the number beside a slider, the kind amount and the running total hold while the pointer is down and change on release.
// Usage: --session <run id with use cases> [--uc <use case title>]. Opens the value dialog of a use case, walks Next to the first estimate slider, drags it, reads the numbers.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const spec = {
  id: 'REQ-450', title: 'Value dialog slider: numbers hold while dragging, change after release', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 90000 });
    if (a.uc) await page.getByText(a.uc, { exact: true }).first().click();
    else await page.getByRole('checkbox', { name: UC_SELECT }).first().evaluate((c) => { let e = c; for (let i = 0; i < 4 && e.parentElement; i++) e = e.parentElement; e.scrollIntoView(); });
    await page.locator('[data-use-case-row]').getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click({ timeout: 60000 });
    const d = page.locator('[role=dialog]'); await d.waitFor({ timeout: 30000 });
    // REQ-771: Edit value on an already valued use case opens the summary panel (Keep / Let me add manually / Recalculate); Recalculate opens the wizard.
    const rc = d.getByRole('button', { name: 'Recalculate', exact: true });
    if (await rc.count()) { await rc.first().click(); await page.waitForTimeout(1500); await d.first().waitFor({ timeout: 30000 }); }
    this.reached = false;
    for (let i = 0; i < 12; i++) {
      if (await d.locator('input[type=range]:visible').count()) { this.reached = true; break; }
      const nx = d.getByRole('button', { name: 'Next', exact: true });
      if (!(await nx.count())) break;
      // Step 1 reads the data first ("Reading your data to plan the value"): Next stays disabled until it finishes, so wait for it.
      if (!(await nx.first().isEnabled())) { await page.waitForFunction(() => [...document.querySelectorAll('[role=dialog] button')].some((b) => b.textContent.trim() === 'Next' && !b.disabled && b.getAttribute('aria-disabled') !== 'true'), null, { timeout: 120000 }).catch(() => {}); if (!(await nx.first().isEnabled())) break; }
      await nx.first().click(); await page.waitForTimeout(1500);
    }
    if (!this.reached) return;
    const ask = d.locator('[data-ask]:has(input[type=range])').first();
    const read = async () => ({
      live: await ask.locator('[data-live-value]').innerText(), box: await ask.locator('input[type=number]').inputValue(),
      amount: (await d.locator('[data-kind-amount]').count()) ? await d.locator('[data-kind-amount]').first().innerText() : null,
      total: (await d.locator('[data-run-total]').count()) ? await d.locator('[data-run-total]').first().innerText() : null });
    const sl = ask.locator('input[type=range]').first(); await sl.scrollIntoViewIfNeeded();
    const b = await sl.boundingBox();
    await page.mouse.move(b.x + b.width * 0.2, b.y + b.height / 2);
    await page.mouse.down(); await page.waitForTimeout(500);
    this.start = await read();
    await page.mouse.move(b.x + b.width * 0.8, b.y + b.height / 2, { steps: 10 });
    await page.waitForTimeout(1200);
    this.held = await read();
    await page.screenshot({ path: `${process.env.WALK_OUT || '.'}/shots/REQ-450_held_${page.viewportSize().width}.png` }).catch(() => {});
    await page.mouse.up(); await page.waitForTimeout(5000);
    this.end = await read();
  },
  async expect(page) {
    const c = checks();
    if (!c.ok(this.reached, 'no estimate slider reached in the value dialog')) return c.failures;
    c.ok(JSON.stringify(this.held) === JSON.stringify(this.start), `a number moved while the pointer was down: ${JSON.stringify(this.start)} -> ${JSON.stringify(this.held)}`);
    c.ok(this.end.live !== this.start.live && this.end.box !== this.start.box, `numbers did not change after release: ${JSON.stringify(this.start)} -> ${JSON.stringify(this.end)}`);
    console.log('REQ-450 numbers', JSON.stringify({ start: this.start, held: this.held, end: this.end }));
    return c.failures;
  },
};
main(spec, import.meta.url);
