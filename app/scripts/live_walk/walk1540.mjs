// REQ-1540 (Amr 20 Dec): the value page is plain, simple language for business users. At 1440x900 (and 1280x800) the value page shows one big number
// and the chosen wireframe's tiles only, no sentence over 20 words, no banned technical term. Usage: --session <run id> --uc <use case title that has a saved value> --uc-id <its id>.
// Not submitted yet: the walk runner is being fixed. Dry-run: test/walk1540.test.mjs style fixture (spec.expect returns failures).
import { checks, main } from './rowwalk.mjs';
export const BANNED = /\b(NPV|CAGR|IRR|ROI|WACC|CAPEX|OPEX|EBITDA|amortiz\w*|discount rate|net present value)\b/i;
export const MAX_WORDS = 20;
export const MAX_TILES = 3; // the chosen wireframe (option A): payback, profit, trust
export const longSentences = (text) => String(text).split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.split(/\s+/).filter(Boolean).length > MAX_WORDS);
const closePermission = async (page) => {
  const dlg = page.locator('[data-permission-dialog]');
  for (let i = 0; i < 5 && await dlg.count(); i += 1) { await dlg.last().getByRole('button', { name: /^close/i }).first().click(); await page.waitForTimeout(500); }
};
export const spec = {
  id: 'REQ-1540', title: 'Value page: one big number, plain short sentences, no jargon', needs: ['session', 'uc', 'uc-id'],
  route: (a) => `/#/build/${a.session}/${a['uc-id']}`,
  async steps(page, a) {
    const pane = page.locator('[data-use-case-pane]').filter({ has: page.getByRole('heading', { name: a.uc, exact: true }) }).first();
    try {
      for (let i = 0; i < 20 && !(await pane.count()); i += 1) { await closePermission(page); await page.waitForTimeout(1000); }
      await closePermission(page);
      await pane.waitFor();
      const change = pane.getByRole('button', { name: /^Change choices/ }).first();
      if (await change.count()) await change.click();
      else {
        await pane.getByRole('button', { name: /^Add or change features/ }).first().click();
        await page.getByRole('dialog', { name: `Add or change features: ${a.uc}`, exact: true }).getByRole('button', { name: /Open all settings$/ }).click();
      }
    } catch (e) { throw new Error(`REQ-1540: could not open the build wizard of use case ${a['uc-id']} "${a.uc}" (Change choices, or Add or change features then Open all settings): ${e.message}`); }
    const panel = page.locator('[data-mvp-value]');
    for (let i = 0; i < 14 && !(await panel.count()); i += 1) {
      await closePermission(page);
      const next = page.getByRole('button', { name: /^Next/ }).first();
      await next.or(panel).first().waitFor({ timeout: 60000 });
      if (await panel.count()) break;
      for (let w = 0; w < 40 && (await next.isDisabled().catch(() => false)); w += 1) await page.waitForTimeout(3000);
      await next.click(); await page.waitForTimeout(700);
    }
    await page.locator('[data-value-big-number]').first().waitFor({ timeout: 30000 });
  },
  async expect(page) {
    const c = checks();
    const big = page.locator('[data-value-big-number]');
    if (!(await c.visible(big, 'value page shows no big number'))) return c.failures;
    c.ok(await big.count() === 1, `${await big.count()} big numbers, expected 1`);
    c.ok(await page.locator('[data-value-tile]').count() <= MAX_TILES, 'more tiles than the chosen wireframe');
    const panel = big.first().locator('xpath=ancestor::*[self::section or self::div][.//*[@data-value-tile]][1]');
    const text = await panel.innerText();
    const bad = text.match(BANNED); c.ok(!bad, `banned technical term on the value page: ${bad && bad[0]}`);
    const long = longSentences(text); c.ok(long.length === 0, `sentence over ${MAX_WORDS} words: "${(long[0] || '').slice(0, 80)}"`);
    return c.failures;
  },
};
main(spec, import.meta.url);
