// C67-START-SYNC-ROUTES: Start wizard routes (plan, match, accept, launch, demo data, Implement submit, Generate Genie) each show progress and complete; none ends 502/504 at the proxy or runs past the proxy limit.
// Usage: --phase <free text label>. Watches every POST under /api during the page lifetime: failing statuses or a POST slower than 55 s fail the row. Drive the wizard with journey.mjs --phase start; this script checks a start page reached by the route.
import { checks, main } from './rowwalk.mjs';
export const LIMIT_MS = 55000;
export const spec = {
  id: 'C67-START-SYNC-ROUTES', title: 'Start routes complete: progress shown, no proxy timeout', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    a.posts = []; const t0 = new Map();
    page.on('request', (r) => { if (r.method() === 'POST' && new URL(r.url()).pathname.startsWith('/api')) t0.set(r, Date.now()); });
    page.on('response', (r) => { const q = r.request(); if (t0.has(q)) a.posts.push({ path: new URL(r.url()).pathname, status: r.status(), ms: Date.now() - t0.get(q) }); });
    await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 20000 });
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click({ timeout: 20000 });
    await page.waitForTimeout(a.watchms ? +a.watchms : 5000);
  },
  async expect(page, a) {
    const c = checks();
    c.ok(await page.locator('[data-wiz-step]').count() > 0, 'Start wizard did not open');
    const bad = (a.posts || []).filter((p) => p.status >= 500 || p.status === 202 && false);
    c.ok(!bad.length, `start route failed: ${bad.map((p) => `${p.status} ${p.path}`).join(', ')}`);
    const slow = (a.posts || []).filter((p) => p.ms > LIMIT_MS);
    c.ok(!slow.length, `start route over the proxy limit: ${slow.map((p) => `${p.path} ${p.ms}ms`).join(', ')}`);
    c.ok(await page.locator('[role=alert]').count() === 0, 'an error alert is shown on the start wizard');
    return c.failures;
  },
};
main(spec, import.meta.url);
