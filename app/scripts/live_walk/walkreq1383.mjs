// REQ-1383: Discover wizard Domains step with many tables: POST /api/inspire/domains/propose answers 200, domains are listed, no 502.
// Usage: --tables c.s.t1,... (many tables).
import { main } from './rowwalk.mjs';
import { wizardTo, watchApi, clean } from './walknw.mjs';
export const spec = {
  id: 'REQ-1383', title: 'Domains step: propose answers 200, domains listed, no 502', needs: ['tables'],
  route: () => '/#/home',
  async steps(page, a) {
    const calls = watchApi(page, /\/api\/inspire\/domains\/propose$/);
    await wizardTo(page, a, 'domains');
    for (let k = 0; k < 300 && !calls.length; k++) await page.waitForTimeout(1000);
    await page.waitForTimeout(3000);
    a.facts = { calls, text: clean(await page.locator('[data-wiz-step=domains]').innerText().catch(() => '')) };
  },
  async expect(_p, a) {
    const f = a.facts || { calls: [], text: '' }; const out = [];
    if (!f.calls.length) out.push('no POST /api/inspire/domains/propose was made');
    for (const c of f.calls.filter((x) => x.status !== 200)) out.push(`domains/propose answered ${c.status}`);
    if (f.text.length < 40) out.push(`Domains step lists no domains: "${f.text}"`);
    if (/502|bad gateway|could not be proposed/i.test(f.text)) out.push(`Domains step shows an error: ${f.text.slice(0, 120)}`);
    return out;
  },
};
main(spec, import.meta.url);
