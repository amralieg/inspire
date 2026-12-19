// REQ-199/331/067/214/329 probe: which use cases of a session hold a built MVP (Usage: --session <id>). Read-only.
import { checks, main } from './rowwalk.mjs';
let seen = {};
export const spec = {
  id: 'REQ-c111-assets', title: 'Built MVP per use case', needs: ['session'],
  route: () => '/#/start',
  async steps(page, a) {
    await page.locator('[data-run]').first().waitFor({ timeout: 30000 }).catch(() => {});
    seen = await page.evaluate(async (id) => {
      const d = await (await fetch('/api/defaults')).json();
      const q = `inspire_database=${encodeURIComponent(d.inspireDatabase || '')}&warehouse_id=${encodeURIComponent(d.warehouseId || '')}&session_id=${id}`;
      const r = await fetch(`/api/inspire/implement/usecase-assets?${q}`); const j = await r.json().catch(() => ({}));
      const u = j.use_cases || {}; const l = Array.isArray(u) ? u : Object.entries(u).map(([k, v]) => ({ id: k, ...(typeof v === 'object' ? v : { v }) }));
      return { status: r.status, n: l.length, sample: JSON.stringify(l[0] || {}).slice(0, 300), hit: l.filter((x) => JSON.stringify(x).match(/true|live|app/i) && Object.values(x).some((v) => v === true || (typeof v === 'string' && /live|ready|built|app/i.test(v)))).slice(0, 8).map((x) => JSON.stringify(x).slice(0, 400)) };
    }, a.session);
    console.log('ASSETS', JSON.stringify(seen));
  },
  async expect() { const c = checks(); c.ok(seen.status === 200, `status ${seen.status}`); return c.failures; },
};
main(spec, import.meta.url);
