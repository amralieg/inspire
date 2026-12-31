// REQ-516-note: the Review list on a completed run: value box red, score box blue. Usage: --session <completed run id>.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
const rgb = (s) => (String(s).match(/[\d.]+/g) || []).slice(0, 3).map(Number);
export const isRed = (s) => { const [r, g, b] = rgb(s); return r > g + 60 && r > b + 60; };
export const isBlue = (s) => { const [r, g, b] = rgb(s); return b > r + 40 && b > g + 10; };
export const spec = {
  id: 'REQ-516-note', title: 'Review list: value box red, score box blue', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 90000 });
    await page.locator('[data-use-case-row] [data-score-box]').first().waitFor({ timeout: 30000 });
  },
  async expect(page) {
    const c = checks();
    const row = page.locator('[data-use-case-row]').first();
    const paint = (sel) => row.locator(sel).first().evaluate((e) => getComputedStyle(e).backgroundColor).catch(() => null);
    const [score, value] = [await paint('[data-score-box]'), await paint('[data-value-box]')];
    console.log(`score=${score} value=${value} script=${await page.evaluate(() => [...document.scripts].map((s) => s.src).filter(Boolean).join(','))}`);
    c.ok(score && isBlue(score), `score box is not blue: ${score}`);
    c.ok(value && isRed(value), `value box is not red: ${value}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
