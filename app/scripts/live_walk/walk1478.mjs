// REQ-1478 live row: a run started with no business name is refused with a plain 400 before any job starts (POST /api/run, the launch the Start page makes).
// Two probes (missing name, blank name) from the signed-in page; neither answer carries a run id. The refusal is declared in expectedBad; any other 4xx/5xx or console error still fails the row.
import { checks, main } from './rowwalk.mjs';
let seen = [];
export const spec = {
  id: 'REQ-1478', title: 'A run with no business name is refused before any job starts', needs: [],
  route: () => '/',
  expectedBad: ['400 POST /api/run', '400 POST /api/run'],
  async steps(page) {
    seen = await page.evaluate(async () => {
      const out = [];
      for (const params of [{ '14_session_id': 'c112wb7-probe' }, { '00_business_name': '   ', '14_session_id': 'c112wb7-probe' }]) {
        const r = await fetch('/api/run', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ params }) });
        const body = await r.json().catch(() => ({}));
        out.push({ status: r.status, text: JSON.stringify(body).slice(0, 300), runId: body.run_id || body.runId || null });
      }
      return out;
    });
    console.log('probe', JSON.stringify(seen));
    await page.evaluate((s) => { const d = document.createElement('pre'); d.style.cssText = 'position:fixed;top:0;left:0;z-index:99999;background:#fff;color:#000;padding:12px;font-size:14px;max-width:90vw;white-space:pre-wrap'; d.textContent = 'REQ-1478 probes\n' + s.map((x) => `${x.status} ${x.text}`).join('\n'); document.body.appendChild(d); }, seen);
  },
  async expect() {
    const c = checks();
    c.ok(seen.length === 2, 'probes did not run');
    for (const [i, x] of seen.entries()) {
      c.ok(x.status === 400, `probe ${i} status ${x.status}, want 400: ${x.text}`);
      c.ok(/Business Name is required/.test(x.text), `probe ${i} message lacks "Business Name is required": ${x.text}`);
      c.ok(!x.runId, `probe ${i} started a run ${x.runId}`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
