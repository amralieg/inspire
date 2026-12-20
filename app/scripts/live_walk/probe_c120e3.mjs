// Read-only probe (REQ-288 walk prep): per session, lists use cases that mention entity matching and any MVP/App link fields.
import { main } from './rowwalk.mjs';
export const spec = {
  id: 'PROBE-C120E3', title: 'Entity-matching use case probe', needs: [], route: () => '/#/home',
  async steps(page) {
    const out = await page.evaluate(async () => {
      const d = await (await fetch('/api/defaults')).json().catch(() => ({}));
      const q = (x) => new URLSearchParams({ inspire_database: d.inspireDatabase, warehouse_id: d.warehouseId, ...x });
      const s = await (await fetch('/api/inspire/sessions?' + q({}))).json().catch(() => ({}));
      const res = [];
      for (const x of (s.sessions || []).slice(0, 20)) {
        const r = await fetch('/api/inspire/usecases?' + q({ session_id: String(x.session_id) }));
        const j = await r.json().catch(() => ({}));
        const rows = j.usecases || j.items || (Array.isArray(j) ? j : []);
        const hit = rows.filter((u) => /entity|match|dedup/i.test(JSON.stringify(u)));
        res.push({ sid: x.session_id, status: r.status, n: rows.length, keys: rows[0] ? Object.keys(rows[0]).slice(0, 40) : [], hits: hit.slice(0, 3).map((u) => JSON.stringify(u).slice(0, 500)) });
      }
      return res;
    });
    for (const o of out) console.log('UCPROBE', JSON.stringify(o));
  },
  async expect() { return []; },
};
main(spec, import.meta.url);
