// REQ-1129: the Discover launch from the wizard: POST /api/run/check answers 200 (never 403) and the run launches. Same wizard path as journey.mjs --phase start.
// Usage: --tables c.s.t1,c.s.t2 [--unreadable ...].
import { main } from './rowwalk.mjs';
import { wizardTo, watchApi } from './walknw.mjs';
export const spec = {
  id: 'REQ-1129', title: 'Launch: POST /api/run/check returns 200 not 403 and the run launches', needs: ['tables'],
  route: () => '/#/home',
  async steps(page, a) {
    const calls = watchApi(page, /^\/api\/run(\/check|\/launch\/[^/]+)?$/);
    await wizardTo(page, a, 'review');
    const start = page.locator('[data-wiz-start]').or(page.getByRole('button', { name: /^Start/ })).first();
    for (let k = 0; k < 120 && (await start.isDisabled().catch(() => true)); k++) await page.waitForTimeout(1000);
    await start.click(); const t0 = Date.now();
    for (let k = 0; k < 120 && !calls.some((c) => c.path === '/api/run' && c.method === 'POST') && !/#\/monitor\//.test(page.url()); k++) await page.waitForTimeout(1000);
    a.facts = { calls: calls.slice(), url: page.url(), waited: Math.round((Date.now() - t0) / 1000) };
  },
  async expect(_p, a) {
    const { calls, url = '', waited } = a.facts || { calls: [] }; const out = [];
    const checks = calls.filter((c) => c.path === '/api/run/check' && c.method === 'POST');
    if (!checks.length) out.push('no POST /api/run/check was made');
    for (const c of checks.filter((x) => x.status !== 200)) out.push(`POST /api/run/check answered ${c.status}`);
    if (!calls.some((c) => (c.path === '/api/run' && c.method === 'POST' && (c.status === 200 || c.status === 202)) || (c.method === 'GET' && c.path.startsWith('/api/run/launch/') && c.status === 200)) && !/#\/monitor\//.test(url)) out.push(`the run did not launch (no 200/202 from POST /api/run) ${waited === undefined ? 'before Start was reached' : `after ${waited}s`}: ${calls.map((c) => `${c.method} ${c.path} ${c.status}`).join(', ')} at ${url}`);
    return out;
  },
};
main(spec, import.meta.url);
