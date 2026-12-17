// C86-VALUE-RECORDS0 (REQ-0048): Calculate value, Data step. Before Next the "Records counted" box reads the scope rows with the sub-label "<noun>s in scope", never 0;
// after Next (plan read) the sub-label reads "<noun>s a year". Usage: --session <run id> [--out dir]. Opens the first use case in turn.
import { checks, main } from './rowwalk.mjs';
const read = async (box) => (await box.innerText()).replace(/\s+/g, ' ').trim();
export const spec = {
  id: 'C86-VALUE-RECORDS0', title: 'Calculate value Data step: records in scope before Next, records a year after', needs: [],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 });
    const label = await page.getByRole('checkbox', { name: /^Select / }).first().getAttribute('aria-label');
    await page.getByText(label.replace(/^Select /, ''), { exact: true }).first().click();
    await page.getByRole('button', { name: /^(Calculate value|Edit value|Edit)$/ }).first().click();
    const d = page.locator('[role=dialog]'); await d.waitFor({ timeout: 20000 });
    const box = d.locator('[data-formula-box=volume]'); await box.waitFor({ timeout: 20000 });
    a.before = [];
    for (let i = 0; i < 8; i++) { a.before.push(await read(box)); await page.waitForTimeout(1500); }
    const w = (await page.viewportSize()).width;
    await page.screenshot({ path: `${a.out || '.'}/C86-VALUE-RECORDS0_before_${w}.png` });
    const next = d.getByRole('button', { name: /^Next$/ });
    await page.waitForFunction(() => { const b = [...document.querySelectorAll('[role=dialog] button')].find((x) => /^Next$/.test(x.textContent.trim())); return b && !b.disabled; }, null, { timeout: 120000 });
    await next.click();
    a.after = [];
    for (let i = 0; i < 30; i++) { a.after.push(await read(box)); if (/a year/.test(a.after.at(-1))) break; await page.waitForTimeout(2000); }
    await page.screenshot({ path: `${a.out || '.'}/C86-VALUE-RECORDS0_after_${w}.png` });
  },
  async expect(page, a) {
    const c = checks();
    console.log('BEFORE', JSON.stringify(a.before)); console.log('AFTER', JSON.stringify(a.after));
    c.ok((a.before || []).length > 0, 'dialog never opened');
    c.ok((a.before || []).every((t) => !/Records counted\s*0(\s|$)/.test(t)), `before Next: reads 0: ${(a.before || []).join(' | ')}`);
    c.ok((a.before || []).some((t) => /Records counted\s*[\d,]{2,}.*records? in scope/i.test(t)), `before Next: no non-zero "records in scope": ${(a.before || []).join(' | ')}`);
    c.ok((a.after || []).some((t) => /[\d,]{2,}.*records? a year/i.test(t)), `after Next: no "records a year": ${(a.after || []).join(' | ')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
