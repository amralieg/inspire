// C86-VALUE-RECORDS0 / C86-02 (REQ-0048), second try. Calculate value Data step: "Records counted" reads the volume term's own unit, never 0.
// Before Next: non-zero count, sub-label "records in scope"; after Next (plan read): "records a year". Usage: --session <run id> [--out dir].
// Every step name is logged BEFORE its action; on any failure the screenshot and DOM of that moment are saved, so the failing step is named (REQ-0048).
import { writeFileSync } from 'node:fs';
import { checks, main } from './rowwalk.mjs';
const read = async (box) => (await box.innerText()).replace(/\s+/g, ' ').trim();
async function step(page, a, name, fn) {
  console.log(`STEP ${name}`); a.stepName = name;
  try { return await fn(); } catch (e) {
    const w = (await page.viewportSize()).width, base = `${a.out || '.'}/fail_C86-VALUE-RECORDS0_${w}_${name.replace(/\W+/g, '_')}`;
    console.log(`STEP-FAILED ${name}: ${String(e.message).split('\n')[0].slice(0, 200)}`);
    await page.screenshot({ path: `${base}.png` }).catch(() => {});
    writeFileSync(`${base}.html`, await page.content().catch(() => ''));
    throw new Error(`step "${name}": ${String(e.message).split('\n')[0].slice(0, 160)}`);
  }
}
export const spec = {
  id: 'C86-VALUE-RECORDS0', title: 'Calculate value Data step: records in scope before Next, records a year after', needs: [],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await step(page, a, 'review_page_loaded', () => page.locator('[data-value-calculate], [data-value-edit]').first().waitFor({ timeout: 90000 }));
    const calc = page.locator('[data-value-calculate]');
    // A use case without a value shows "Calculate value"; one with a value shows "Edit" (opens a panel with "Recalculate" that opens the same dialog).
    if (await calc.count()) await step(page, a, 'click_calculate_value', () => calc.first().click({ timeout: 20000 }));
    else {
      await step(page, a, 'click_edit', () => page.locator('[data-value-edit]').first().click({ timeout: 20000 }));
      await step(page, a, 'click_recalculate', () => page.getByRole('button', { name: 'Recalculate' }).first().click({ timeout: 20000 }));
    }
    const d = page.locator('[role=dialog]').filter({ has: page.locator('#calculate-value-title') });
    await step(page, a, 'dialog_open', () => d.waitFor({ timeout: 30000 }));
    const box = d.locator('[data-formula-box=volume]');
    await step(page, a, 'volume_box_visible', () => box.waitFor({ timeout: 30000 }));
    a.before = [];
    await step(page, a, 'read_before_next', async () => { const t0 = Date.now(); let prev = ''; for (let i = 0; i < 48; i++) { const t = await read(box); if (t !== prev) { console.log(`READ +${Date.now() - t0}ms ${t}`); prev = t; } a.before.push(t); await page.waitForTimeout(250); } });
    const w = (await page.viewportSize()).width;
    await page.screenshot({ path: `${a.out || '.'}/C86-VALUE-RECORDS0_before_${w}.png` });
    await step(page, a, 'wait_next_enabled', () => page.waitForFunction(() => { const b = [...document.querySelectorAll('[role=dialog] button')].find((x) => /^Next$/.test(x.textContent.trim())); return b && !b.disabled; }, null, { timeout: 120000 }));
    await step(page, a, 'click_next', () => d.getByRole('button', { name: /^Next$/ }).click({ timeout: 20000 }));
    a.after = [];
    await step(page, a, 'read_after_next', async () => { for (let i = 0; i < 30; i++) { a.after.push(await read(box)); if (/a year/.test(a.after.at(-1))) break; await page.waitForTimeout(2000); } });
    await page.screenshot({ path: `${a.out || '.'}/C86-VALUE-RECORDS0_after_${w}.png` });
  },
  async expect(page, a) {
    const c = checks();
    console.log('BEFORE', JSON.stringify(a.before)); console.log('AFTER', JSON.stringify(a.after));
    c.ok((a.before || []).length > 0, `dialog never opened (last step ${a.stepName})`);
    c.ok((a.before || []).every((t) => !/Records counted\s*0(\s|$)/.test(t)), `before Next: reads 0: ${(a.before || []).join(' | ')}`);
    c.ok((a.before || []).some((t) => /Records counted\s*[\d,]{2,}.*records? in scope/i.test(t)), `before Next: no non-zero "records in scope": ${(a.before || []).join(' | ')}`);
    c.ok((a.after || []).some((t) => /[\d,]{2,}.*records? a year/i.test(t)), `after Next: no "records a year": ${(a.after || []).join(' | ')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
