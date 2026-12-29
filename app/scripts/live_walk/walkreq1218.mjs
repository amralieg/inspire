// REQ-1218: the Value totals on the Review page load with no HTTP 403 and show values (1440 and 1280).
// Usage: --session <finished Discover run id>.
import { main } from './rowwalk.mjs';
import { watchApi, clean } from './walknw.mjs';
export const spec = {
  id: 'REQ-1218', title: 'Value totals load with no 403 and show values', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const calls = watchApi(page, /\/api\/inspire\/value\/totals$/);
    await page.getByRole('checkbox', { name: /^Select (?!all$)/ }).first().waitFor({ timeout: 90000 });
    for (let k = 0; k < 60 && !calls.length; k++) await page.waitForTimeout(1000);
    await page.waitForTimeout(4000);
    const tot = page.locator('[data-total-amount],[data-value-total]');
    a.facts = { calls, totals: await tot.evaluateAll((l) => l.map((e) => e.textContent.replace(/\s+/g, ' ').trim())).catch(() => []), n: await tot.count() };
  },
  async expect(_p, a) {
    const f = a.facts || { calls: [], totals: [], n: 0 }; const out = [];
    if (!f.calls.length) out.push('no GET /api/inspire/value/totals was made');
    for (const c of f.calls.filter((x) => x.status !== 200)) out.push(`value totals answered ${c.status}`);
    if (!f.n) out.push('the page shows no value total element');
    else if (!f.totals.some((t) => /\d/.test(t))) out.push(`value totals show no number: ${f.totals.join(' | ').slice(0, 160)}`);
    return out;
  },
};
main(spec, import.meta.url);
