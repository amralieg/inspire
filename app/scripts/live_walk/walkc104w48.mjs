// c104w48: REQ-592 (prompt cache line), REQ-635 (third-party notices), REQ-590 (first_use_case_at) on an installed App.
// Usage: --row 592|635|590 [--session <id>]
import { checks, main } from './rowwalk.mjs';
const rows = {
  635: {
    id: 'REQ-635', title: 'Third-party notices served by the App',
    route: () => '/',
    // the browser downloads a .txt (page.goto fails with 'Download is starting'): fetch it from the App origin and show the text, so the screenshot shows what the App serves.
    async steps(page) {
      await page.waitForTimeout(1500);
      const r = await page.evaluate(async () => { const x = await fetch('/THIRD_PARTY_NOTICES.txt'); const t = await x.text(); document.body.innerHTML = '<pre style="white-space:pre-wrap;font-size:11px"></pre>'; document.querySelector('pre').textContent = t.slice(0, 6000); return { status: x.status, type: x.headers.get('content-type'), len: t.length, text: t }; });
      page.__notices = r;
    },
    async expect(page) {
      const c = checks(); const r = page.__notices || {}; const t = r.text || '';
      c.ok(r.status === 200, `status ${r.status}`);
      c.ok(t.length > 2000, `notices page is ${t.length} chars`);
      c.ok(/exceljs/i.test(t) && /MIT|Apache|BSD/.test(t), 'notices do not list exceljs with a licence');
      c.ok(!/fpdf2/i.test(t), 'fpdf2 still listed');
      return c.failures;
    },
  },
  592: {
    id: 'REQ-592', title: 'Run view shows prompt cache hit % and $ saved', needs: ['session'],
    route: (a) => `/#/monitor/${a.session}`,
    async steps(page) { await page.waitForTimeout(6000); },
    async expect(page) {
      const c = checks(); const el = page.locator('[data-prompt-cache]');
      c.ok(await el.count() > 0, 'no [data-prompt-cache] line on the monitor page');
      const t = (await el.first().innerText().catch(() => '')) || '';
      c.ok(/Prompt cache: \d+% cached/.test(t) && /saved/.test(t), `cache line is "${t}"`);
      return c.failures;
    },
  },
  590: {
    id: 'REQ-590', title: 'step-results reports first_use_case_at once a use case landed', needs: ['session'],
    route: (a) => `/#/monitor/${a.session}`,
    // GET /api/inspire/step-results from the App origin with the App's own defaults; keep the body.
    async steps(page, a) {
      await page.waitForTimeout(1500);
      page.__sr = await page.evaluate(async (sid) => {
        const d = await (await fetch('/api/defaults')).json().catch(() => ({}));
        const q = new URLSearchParams({ inspire_database: d.inspireDatabase, warehouse_id: d.warehouseId, session_id: String(sid) });
        const r = await fetch('/api/inspire/step-results?' + q); const j = await r.json().catch(() => null);
        document.body.innerHTML = '<pre style="font-size:13px"></pre>'; document.querySelector('pre').textContent = `GET /api/inspire/step-results -> ${r.status}\nfirst_use_case_at: ${j && j.results && j.results.first_use_case_at}\nuse cases: ${j && j.results && j.results._use_case_count}`;
        return j && { status: r.status, first_use_case_at: j.results && j.results.first_use_case_at };
      }, a.session);
    },
    async expect(page) {
      const c = checks(); const j = page.__sr;
      c.ok(!!j && j.status === 200, `step-results status ${j && j.status}`);
      c.ok(j && typeof j.first_use_case_at === 'string' && !Number.isNaN(Date.parse(j.first_use_case_at)), `first_use_case_at is ${JSON.stringify(j && j.first_use_case_at)}`);
      return c.failures;
    },
  },
};
const spec = rows[process.argv[process.argv.indexOf('--row') + 1]];
main(spec, import.meta.url);
