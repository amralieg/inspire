// REQ-590: the Monitoring board of a run reports when the first use case landed (first_use_case_at in GET /api/inspire/step-results).
// Usage: --session <run id> --db <catalog.schema of the run's inspire database> --warehouse <id>. The row records the API value; the caller compares it with the same instant read by SQL from the step table.
import { writeFileSync } from 'node:fs';
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-590', title: 'Monitoring board: first_use_case_at is a real instant, equal to the SQL first-use-case time', needs: ['session', 'db', 'warehouse'],
  route: (a) => `/#/monitor/${a.session}`,
  async steps(page) { await page.waitForTimeout(4000); },
  async expect(page, a) {
    const c = checks();
    const r = await page.evaluate(async ({ db, wh, s }) => {
      const x = await fetch(`/api/inspire/step-results?inspire_database=${encodeURIComponent(db)}&warehouse_id=${wh}&session_id=${s}`);
      return { status: x.status, body: await x.text() };
    }, { db: a.db, wh: a.warehouse, s: a.session });
    c.ok(r.status === 200, `step-results answered HTTP ${r.status}`);
    let j = {}; try { j = JSON.parse(r.body); } catch { c.ok(false, 'step-results is not JSON'); }
    const at = j.first_use_case_at ?? j.results?.first_use_case_at ?? j.data?.first_use_case_at ?? null;
    const count = j._use_case_count ?? j.results?._use_case_count ?? j.data?._use_case_count ?? null;
    c.ok(typeof at === 'string' && !Number.isNaN(Date.parse(at)), `first_use_case_at is not a valid instant: ${JSON.stringify(at)}`);
    writeFileSync(`${a.out}/req590_api.json`, JSON.stringify({ first_use_case_at: at, use_case_count: count, keys: Object.keys(j).slice(0, 20) }));
    const board = await page.locator('body').innerText();
    c.ok(/use case/i.test(board), 'the Monitoring page shows no use case text');
    return c.failures;
  },
};
main(spec, import.meta.url);
