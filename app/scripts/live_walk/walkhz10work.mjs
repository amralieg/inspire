// REQ-1124 / REQ-1151 (hz10): a built MVP App answers GET /api/app with 200 and its Work page (a queue page's #/<id>/work) opens with rows.
// Usage: --app <MVP App URL> --req REQ-1124|REQ-1151. Fails when /api/app is not 200, when no page of the App is a Work queue page, or when the Work page shows no rows.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: process.argv.includes('REQ-1151') ? 'REQ-1151w' : 'REQ-1124w', title: 'Built MVP App: /api/app 200 and the Work queue page shows rows', needs: [],
  route: () => '/',
  async steps(page) {
    const r = await page.evaluate(async () => {
      const x = await fetch('/api/app'); const t = await x.text(); let pages = [];
      try { pages = (JSON.parse(t).pages || []).map((p) => ({ id: p.id, layout: p.layout && (p.layout.id || p.layout.contract) || '', work: p.layout ? p.layout.work || '' : 'queue', records: !!p.records })); } catch {}
      return { status: x.status, text: t.slice(0, 120), pages };
    });
    page.__api = r;
    const q = r.pages.find((p) => p.records && p.work === 'queue');
    page.__q = q;
    if (q) { await page.goto(page.url().split('#')[0] + `#/${q.id}/work`, { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(6000); }
  },
  async expect(page) {
    const c = checks(); const r = page.__api;
    console.log('API_APP', r.status, JSON.stringify(r.pages));
    c.ok(r.status === 200, `GET /api/app status ${r.status}: ${r.text}`);
    c.ok(!!page.__q, `no Work queue page among ${r.pages.length} pages`);
    const rows = await page.locator('[role=row], tbody tr, [data-work-row]').count();
    const body = await page.locator('body').innerText().catch(() => '');
    console.log('WORK_PROBE', JSON.stringify({ url: page.url(), rows, text: body.replace(/\s+/g, ' ').slice(0, 300) }));
    c.ok(!!page.__q && rows > 0, `Work page (${page.__q && page.__q.id}) shows ${rows} rows`);
    return c.failures;
  },
};
main(spec, import.meta.url);
