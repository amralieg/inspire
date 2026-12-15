// REQ-484: an MVP App page whose use case has a saved value shows the value-saved counter chip in the top bar; clicking it opens the leaderboard; the counter read answers shown:true.
// Usage: --page <page id of an MVP App page with a saved value>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-484', title: 'MVP value-saved counter chip', needs: ['page'],
  route: (a) => `/#/${encodeURIComponent(a.page)}`,
  async steps(page) { await page.locator('[data-value-chip]').first().waitFor({ timeout: 40000 }); },
  async expect(page, a) {
    const c = checks();
    if (!(await c.visible(page.locator('[data-value-chip]'), 'value counter chip not shown'))) return c.failures;
    const txt = (await page.locator('[data-chip-value]').first().innerText()).trim();
    c.ok(/\d/.test(txt), `chip text has no number: "${txt}"`);
    const api = await page.request.get(new URL(`/api/value/counter?page=${encodeURIComponent(a.page)}`, page.url()).href);
    const j = await api.json().catch(() => ({}));
    c.ok(api.status() === 200 && j.shown === true && j.per_case > 0 && j.team && j.disclaimer, `counter read not shown: ${api.status()} ${JSON.stringify(j).slice(0, 160)}`);
    console.log(`chip="${txt}" per_case=${j.per_case} team=${JSON.stringify(j.team)} badges=${(j.badges || []).length}`);
    await page.locator('[data-value-chip]').first().click();
    await page.waitForTimeout(1500);
    c.ok(await page.locator('.value-chip-wrap [role=dialog], .value-chip-wrap [data-value-leaders], .value-chip-wrap > :not(button)').count() > 0, 'clicking the chip opened nothing');
    return c.failures;
  },
};
main(spec, import.meta.url);
