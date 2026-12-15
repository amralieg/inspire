// C67-START-SYNC-ROUTES (walkstart2): the demo-data start route and the implement submit route answer on the one launch board.
// R01 (--row demo): open I-don't-have-data, press Generate; POST /api/demo-data/start must answer 202 (or 200 inside the limit), the page follows
//   GET /api/run/launch/:id to done and leaves the form. R02 (--row implement): POST /api/inspire/implement/submit with --spec JSON path or
//   --body inline JSON, from the signed-in page; 202 then follow, 409 on a second identical submit is the in-flight guard (recorded, not a failure).
// Args: --row demo|implement  --biz NAME  --body JSON (implement body)   Watches every /api POST and every launch poll.
import { checks, main } from './rowwalk.mjs';
export const LIMIT_MS = 55000;
export function judge(posts, polls, route) {
  const mine = posts.filter((p) => p.path === route);
  const c = checks();
  c.ok(mine.length > 0, `no POST ${route} was sent`);
  c.ok(mine.some((p) => p.status === 202 || p.status === 200 || p.status === 409), `${route} answered ${mine.map((p) => p.status).join(',') || 'nothing'}, not 202/200/409`);
  c.ok(!posts.some((p) => p.status >= 500) && !polls.some((p) => p.status >= 500), `a 5xx on the start or its follow: ${[...posts, ...polls].filter((p) => p.status >= 500).map((p) => `${p.status} ${p.path}`).join(', ')}`);
  c.ok(!mine.some((p) => p.ms > LIMIT_MS), `${route} over the proxy limit`);
  return { c, mine };
}
export const spec = {
  id: 'C67-START-SYNC-ROUTES', title: 'Demo-data start and implement submit answer on the launch board', needs: [],
  route: (a) => (a.row === 'implement' ? '/#/home' : '/#/generate-data'),
  async steps(page, a) {
    a.posts = []; a.polls = []; const t0 = new Map();
    page.on('request', (r) => { if (r.method() === 'POST' && new URL(r.url()).pathname.startsWith('/api')) t0.set(r, Date.now()); });
    page.on('response', async (r) => {
      const u = new URL(r.url()); const q = r.request();
      if (t0.has(q)) { const body = await r.json().catch(() => ({})); a.posts.push({ path: u.pathname, status: r.status(), ms: Date.now() - t0.get(q), launch: body.launch_id || body.id || null, body: r.status() >= 400 ? JSON.stringify(body).slice(0, 600) : undefined }); }
      if (u.pathname.startsWith('/api/run/launch/')) a.polls.push({ path: u.pathname, status: r.status() });
    });
    if (a.row === 'implement') {
      a.sub = [];
      for (let i = 0; i < 2; i++) {
        const out = await page.evaluate(async ({ body, token }) => {
          const r = await fetch('/api/inspire/implement/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
          return { status: r.status, text: (await r.text()).slice(0, 300) };
        }, { body: a.body, token: '' });
        a.sub.push(out); a.posts.push({ path: '/api/inspire/implement/submit', status: out.status, ms: 0 });
        if (out.status === 202) { // follow like the page does, up to 4 min
          const id = (JSON.parse(out.text.length < 300 ? out.text : '{}') || {}).launch_id;
          if (id) for (let k = 0; k < 40; k++) { const p = await page.evaluate(async (i2) => { const r = await fetch(`/api/run/launch/${i2}`); return { status: r.status, text: (await r.text()).slice(0, 200) }; }, id); a.polls.push({ path: `/api/run/launch/${id}`, status: p.status }); if (!/starting|running|pending/i.test(p.text)) break; await page.waitForTimeout(6000); }
        }
      }
      return;
    }
    const env = await page.evaluate(async () => { const d = await (await fetch('/api/defaults')).json().catch(() => ({})); return { skips: d.envSkipsSetupWizard, assets: [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()) }; });
    console.log('DEFAULTS', JSON.stringify(env));
    const biz = a.biz || 'Scratch Bakery';
    await page.locator('input[type=text]').first().fill(biz, { timeout: 20000 });
    await page.locator('textarea').first().fill('A small neighbourhood bakery: customers, orders and daily sales.', { timeout: 20000 });
    await page.getByRole('button', { name: /Generate data/ }).first().click({ timeout: 20000 });
    await page.waitForResponse((r) => r.url().includes('/api/demo-data/start'), { timeout: 70000 });
    await page.waitForFunction(() => !document.querySelector('form') || /monitor/i.test(location.hash), null, { timeout: 120000 }).catch(() => {});
    await page.waitForTimeout(3000);
  },
  async expect(page, a) {
    const route = a.row === 'implement' ? '/api/inspire/implement/submit' : '/api/demo-data/start';
    const { c, mine } = judge(a.posts || [], a.polls || [], route);
    a.record = { statuses: mine.map((p) => p.status), refusals: mine.filter((p) => p.body).map((p) => p.body), polls: (a.polls || []).length, sub: a.sub || null };
    console.log('RECORD', JSON.stringify(a.record));
    c.ok(await page.locator('[role=alert]').count() === 0, 'an error alert is shown');
    if (a.row !== 'implement') c.ok(!(await page.locator('form').count()) || /monitor/i.test(page.url()), 'the page did not leave the start form after the launch');
    return c.failures;
  },
};
main(spec, import.meta.url);
