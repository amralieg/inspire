// REQ-1124: a built MVP App serves /api/app (200, no missing-module 500) and its Work page opens with rows.
// Usage: submit with --app <the built MVP App URL> (not the Inspire App). Needs no other args.
import { checks, main } from './rowwalk.mjs';
import { openScreen } from './openScreen.mjs';
export const spec = {
  id: 'REQ-1124', title: 'Built MVP App: /api/app answers 200 and the Work page shows rows', needs: [],
  route: () => '/',
  async steps(page) {
    await openScreen(page); // a generated App lands in Genie full-screen; Work is on the Screen view
    const link = page.getByRole('link', { name: /^Work\b/ }).first();
    const tab = page.getByRole('tab', { name: /^Work\b/ }).first();
    const btn = page.getByRole('button', { name: /^Work\b/ }).first();
    for (const l of [link, tab, btn]) { if (await l.isVisible().catch(() => false)) { await l.click({ timeout: 10000 }); break; } }
    await page.waitForTimeout(4000);
  },
  async expect(page) {
    const c = checks();
    const r = await page.evaluate(async () => { const x = await fetch('/api/app'); const t = await x.text(); let pg = ''; try { const j = JSON.parse(t); pg = JSON.stringify(j.pages || Object.keys(j)).slice(0, 1200); } catch {} return { status: x.status, text: t.slice(0, 160), pages: pg }; }).catch((e) => ({ status: 0, text: String(e) }));
    c.ok(r.status === 200, `GET /api/app status ${r.status}: ${r.text}`);
    const body = await page.locator('body').innerText().catch(() => '');
    c.ok(/work/i.test(body), 'no Work surface on the MVP page');
    const rows = await page.locator('[role=row], tbody tr, [data-work-row], li').count();
    c.ok(rows > 0, 'Work page shows no rows');
    console.log('API_APP_PAGES', r.pages);
    console.log('WORK_PROBE', JSON.stringify({ url: page.url(), rows, text: body.slice(0, 400) }));
    return c.failures;
  },
};
main(spec, import.meta.url);
