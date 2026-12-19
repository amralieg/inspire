// REQ-609 live walk: the Review run header shows two equal cards (value, discovery effort saved); "See the hours" opens the editable hours table
// (use cases, MVPs, docs x hours each, rate, Reset to typical, Save for all runs) whose Total equals the sum of count x hours; changing hours changes the card.
// Usage: --session <run id with at least one use case>.
import { checks, main } from './rowwalk.mjs';
const num = (s) => Number(String(s).replace(/[^0-9.]/g, '')) || 0;
export const spec = {
  id: 'REQ-609', title: 'Review run header: two cards, hours table editable, total hours match the counts', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    await page.locator('[data-run-box]').first().waitFor({ timeout: 90000 });
    await page.locator('[data-consultant-saved]').first().waitFor({ timeout: 60000 });
    await page.getByRole('button', { name: 'See the hours' }).first().click();
    await page.locator('[data-consultant-hours]').first().waitFor({ timeout: 15000 });
  },
  async expect(page) {
    const c = checks();
    if (!(await c.visible(page.locator('[data-run-box]'), 'run header box missing'))) return c.failures;
    const value = page.locator('[data-run-value-box]').first(); const saved = page.locator('[data-consultant-saved]').first();
    c.ok(await value.isVisible(), 'value card not visible'); c.ok(await saved.isVisible(), 'discovery effort saved card not visible');
    const [vb, sb] = [await value.boundingBox(), await saved.boundingBox()];
    if (vb && sb) { c.ok(Math.abs(vb.width - sb.width) <= 2, `cards not equal width: ${Math.round(vb.width)} vs ${Math.round(sb.width)}`); c.ok(Math.abs(vb.y - sb.y) <= 2, 'cards not on one row'); }
    const hours = page.locator('[data-consultant-hours]').first();
    const text = await hours.innerText();
    for (const t of [/use case/i, /MVP/i, /document|doc/i, /Hours each/, /Rate per hour/, /Reset to typical/, /Save for all runs/]) c.ok(t.test(text), `hours table lacks ${t}`);
    const rows = await hours.locator('tbody tr').evaluateAll((trs) => trs.map((tr) => [...tr.children].map((td) => td.innerText.trim())));
    const body = rows.filter((r) => r.length === 4);
    let sum = 0; for (const r of body) { c.ok(num(r[1]) * num(await Promise.resolve(hours.locator('tbody tr').nth(body.indexOf(r)).locator('input').first().inputValue())) === num(r[3]), `row ${r[0]} hours != count x hours each`); sum += num(r[3]); }
    const total = rows.find((r) => r[0] === 'Total'); c.ok(total && num(total[1]) === sum, `Total ${total && total[1]} != sum of rows ${sum}`);
    c.ok(body.length === 3, `expected 3 kind rows, got ${body.length}`);
    c.ok(sum > 0, 'total hours is 0 for a run with use cases');
    const line = await saved.innerText(); c.ok(new RegExp(`${sum} hours at`).test(line), `card says "${line.replace(/\s+/g, ' ').slice(0, 120)}" not ${sum} hours`);
    // edit: hours per use case +1 changes the card's hours; Reset restores it.
    const first = hours.locator('tbody tr').first().locator('input').first(); const was = await first.inputValue();
    await first.fill(String(num(was) + 1)); await page.waitForTimeout(500);
    const line2 = await saved.innerText(); c.ok(line2 !== line, 'editing hours did not change the card');
    await hours.getByRole('button', { name: /Reset to typical/ }).click(); await page.waitForTimeout(500);
    c.ok(await first.inputValue() === was, `Reset to typical did not restore ${was} hours per use case`);
    return c.failures;
  },
};
main(spec, import.meta.url);
