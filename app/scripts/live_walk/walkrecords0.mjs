// C86-VALUE-RECORDS0: on the Data step of Calculate value, the formula bar's "Records counted" box never reads 0: it shows the scope's rows, or "counting…".
// Usage: [--session <run id>] [--n 3]; without --session it opens the demo from the Start page (#/start), where the "Open the demo" button lives. Opens the first n use cases in turn.
import { checks, main } from './rowwalk.mjs';
// The header checkbox is labelled "Select all"; only a use case row's checkbox is "Select <title>".
export const rowLabels = (labels) => labels.filter((l) => /^Select /.test(l || '') && l !== 'Select all');
export const spec = {
  id: 'C86-VALUE-RECORDS0', title: 'Calculate value Data step: Records counted is the scope rows, never 0', needs: [],
  route: (a) => (a.session ? `/#/review/${a.session}` : '/#/start'),
  async steps(page, a) {
    if (!a.session) await page.getByRole('button', { name: /Open the demo/ }).click({ timeout: 30000 });
    await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 });
    a.seen = [];
    const names = rowLabels(await page.getByRole('checkbox', { name: /^Select / }).evaluateAll((els) => els.map((e) => e.getAttribute('aria-label'))));
    for (const label of names.slice(0, Number(a.n) || 3)) {
      const title = label.replace(/^Select /, '');
      // A row with a value has an "Edit value" box button, then the panel's Recalculate opens the wizard; a row without one has "Calculate value".
      const row = page.locator('[data-use-case-row]').filter({ has: page.getByRole('checkbox', { name: label }) }).first();
      await row.locator('[data-value-edit], [data-value-calculate]').first().click({ timeout: 20000 });
      const recalc = page.getByRole('button', { name: 'Recalculate' });
      if (await recalc.waitFor({ timeout: 4000 }).then(() => true, () => false)) await recalc.click();
      const d = page.locator('[role=dialog]'); await d.waitFor({ timeout: 20000 });
      const box = d.locator('[data-formula-box=volume]');
      await box.waitFor({ timeout: 20000 });
      const texts = [];
      for (let i = 0; i < 6; i++) { texts.push((await box.innerText()).replace(/\s+/g, ' ').trim()); await page.waitForTimeout(1500); }
      a.seen.push({ title, texts, scope: await d.locator('[data-scope-count]').allInnerTexts().catch(() => []) });
      await page.screenshot({ path: `${a.out || '.'}/C86-VALUE-RECORDS0_${a.seen.length}_${(await page.viewportSize()).width}.png` });
      await page.keyboard.press('Escape'); await page.waitForTimeout(800);
    }
  },
  async expect(page, a) {
    const c = checks();
    c.ok((a.seen || []).length > 0, 'no use case was opened');
    for (const s of a.seen || []) {
      console.log('SEEN', JSON.stringify(s));
      c.ok(s.texts.every((t) => !/Records counted\s*0(\s|$)/.test(t)), `${s.title}: header read 0: ${s.texts.join(' | ')}`);
      c.ok(s.texts.some((t) => /Records counted\s*[\d,]{2,}/.test(t)) || s.texts.every((t) => /counting/.test(t)), `${s.title}: no real count or counting state: ${s.texts.join(' | ')}`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
