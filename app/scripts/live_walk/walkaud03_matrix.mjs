// REQ-AUD-03 access matrix probe, as the walk identity (a person who is not the deployer). Rows R01..R04 evidence from the App's own picker routes and a
// direct SQL read as the same person. Usage: --schema cat.schema --rows t1 --mask t2 --noaccess t3 [--hidden-catalog name] [--warehouse id]
import { checks, main } from './rowwalk.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const TOKEN = process.env.WALK_TOKEN || '';
export const spec = {
  id: 'REQ-AUD-03', title: 'Access matrix as a non-deployer: picker verdicts and policy-filtered reads', needs: ['schema', 'rows', 'mask', 'noaccess'],
  route: () => '/',
  async steps(page, a) {
    const [cat, sch] = a.schema.split('.');
    const get = async (p) => { const r = await page.request.get((process.env.WALK_APP || '').replace(/\/$/, '') + p, { timeout: 90000 }); let j = null; try { j = await r.json(); } catch { /* not json */ } return { status: r.status(), body: j }; };
    this.ev = {};
    this.ev.catalogs = await get('/api/catalogs?include_unreadable=1');
    this.ev.schemas = await get(`/api/catalogs/${cat}/schemas?include_unreadable=1`);
    this.ev.tables = await get(`/api/tables/${cat}/${sch}?include_unreadable=1`);
    // the same person reading the policy tables directly (the platform's own enforcement the App's scan inherits)
    const ws = process.env.WALK_HOST || '';
    if (ws && a.warehouse) {
      const run = async (statement) => {
        const r = await fetch(`${ws}/api/2.0/sql/statements`, { method: 'POST', headers: { Authorization: `Bearer ${TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify({ warehouse_id: a.warehouse, statement, wait_timeout: '30s' }) });
        const j = await r.json(); return { state: j.status?.state, err: j.status?.error?.message?.slice(0, 160), rows: j.result?.data_array };
      };
      this.ev.sqlRows = await run(`SELECT id, region, amount FROM ${a.schema}.${a.rows} ORDER BY id`);
      this.ev.sqlMask = await run(`SELECT id, label, secret_code FROM ${a.schema}.${a.mask} ORDER BY id`);
      this.ev.sqlNo = await run(`SELECT * FROM ${a.schema}.${a.noaccess}`);
    }
    if (a.out) { mkdirSync(a.out, { recursive: true }); writeFileSync(`${a.out}/aud03_probe.json`, JSON.stringify(this.ev, null, 1).split(TOKEN).join('***')); }
  },
  async expect(page, a) {
    const c = checks(); const ev = this.ev || {};
    const tabs = ev.tables?.body?.tables || ev.tables?.body?.items || ev.tables?.body || [];
    const list = Array.isArray(tabs) ? tabs : [];
    const byName = Object.fromEntries(list.map((t) => [t.name, t]));
    c.ok(ev.tables?.status === 200, `tables route status ${ev.tables?.status}`);
    const no = byName[a.noaccess];
    c.ok(!!no, `R03 inaccessible table ${a.noaccess} is silently dropped from the listing`);
    c.ok(no && (no.readable === false || no.pickable === false), `R03 inaccessible table ${a.noaccess} is not marked unreadable: ${JSON.stringify(no)}`);
    c.ok(!!byName[a.rows] && !!byName[a.mask], 'R01/R02 policy tables are not listed for the person');
    if (a['hidden-catalog']) {
      const cats = JSON.stringify(ev.catalogs?.body || '');
      c.ok(!cats.includes(`"${a['hidden-catalog']}"`), `R04 deployer-only catalog ${a['hidden-catalog']} is visible to the non-deployer`);
    }
    if (ev.sqlRows) c.ok(ev.sqlRows.state === 'SUCCEEDED' && (ev.sqlRows.rows || []).every((r) => r[1] === 'open') && (ev.sqlRows.rows || []).length === 2, `R01 row filter not honoured: ${JSON.stringify(ev.sqlRows)}`);
    if (ev.sqlMask) c.ok(ev.sqlMask.state === 'SUCCEEDED' && (ev.sqlMask.rows || []).every((r) => !String(r[2]).startsWith('SECRET')), `R02 masked column shown unmasked: ${JSON.stringify(ev.sqlMask)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
