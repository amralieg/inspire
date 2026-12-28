// C87-IMPL-LOOKUP-FALSE-DENY (REQ-418): GET /api/inspire/implement/table-lookup as the walk identity. A table the walk identity cannot read is refused in the person's name
// ("You can't read ..."), never as "The App can't read ...". Usage: --denied <c.s.t the walk identity cannot read but the App can> --missing <c.s.t that does not exist> --db <inspire db> --wh <warehouse id>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'C87-IMPL-LOOKUP-FALSE-DENY', title: 'Implement table lookup names the person, not the App, for a table the person cannot read', needs: ['denied', 'missing', 'db', 'wh'],
  route: () => '/',
  async steps(page, a) {
    const base = new URL('/', page.url() === 'about:blank' ? process.env.WALK_APP : page.url()).origin + new URL(process.env.WALK_APP).pathname.replace(/\/$/, '');
    const get = async (table) => { const r = await page.request.get(`${base}/api/inspire/implement/table-lookup?inspire_database=${encodeURIComponent(a.db)}&warehouse_id=${a.wh}&table=${encodeURIComponent(table)}`); return { status: r.status(), body: await r.json().catch(() => ({})) }; };
    a.got = { denied: await get(a.denied), missing: await get(a.missing) };
  },
  async expect(page, a) {
    const c = checks();
    for (const k of ['denied', 'missing']) {
      const { status, body } = a.got[k];
      console.log(`RESPONSE ${k} status=${status} ${JSON.stringify(body)}`);
      c.ok(status === 200 && body.readable === false, `${k}: expected 200 readable:false, got ${status} ${JSON.stringify(body)}`);
      c.ok(!/The App can't read/.test(body.reason || ''), `${k}: the refusal blames the App: ${body.reason}`);
      // a table the person's grant refuses names the person; a table that does not exist is refused earlier by the type check, in its own words
      if (k === 'denied') c.ok(/^You can't read/.test(body.reason || ''), `${k}: the refusal does not name the person: ${body.reason}`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
