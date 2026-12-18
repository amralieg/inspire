// REQ-512: Review rows carry Build MVP / Generate docs / Calculate value, every column header sorts (aria-sort, second click flips),
// and ticking rows shows the bulk bar with the same actions for N. Usage: [--session <finished run id>]; without it the walk picks
// the run with the most use cases from the App's own run list. Read-only: it ticks and sorts, it starts no build, docs or value run.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';

export const HEADS = ['no', 'name', 'mvp', 'docs', 'score', 'value'];
const sortOf = (page, key) => page.locator(`[data-sort-head="${key}"]`).first()
  .evaluate((el) => (el.closest('[aria-sort]') || el.querySelector('[aria-sort]'))?.getAttribute('aria-sort') ?? null).catch(() => 'missing');

// The run to walk: --session, else the stored run with the most use cases (the list payload has no results, so the first with a count wins).
export async function pickSession(page, a) {
  if (a.session) return a.session;
  const d = await page.evaluate(async () => (await fetch('/api/defaults')).json());
  const q = new URLSearchParams({ inspire_database: d.inspireDatabase, warehouse_id: d.warehouseId });
  const r = await page.evaluate(async (u) => { const x = await fetch(u); return { status: x.status, body: await x.json().catch(() => ({})) }; }, `/api/inspire/sessions?${q}`);
  const list = (r.body.sessions || r.body || []).filter?.((s) => s && s.session_id) || [];
  // A finished run (completed_percent 100) with the most use cases; an unfinished run opens as a Live Preview, which has no Build MVP (isProgressive).
  const ucN = (s) => Math.max(0, ...Object.entries(s).filter(([k, v]) => /use_?case/i.test(k) && Number.isFinite(+v)).map(([, v]) => +v));
  const done = list.filter((s) => +s.completed_percent >= 100);
  console.log(`runs ${list.length}, finished ${done.length}: ${list.slice(0, 12).map((s) => `${s.session_id}:${s.completed_percent}%:${ucN(s)}`).join(' ')}`);
  const best = [...(done.length ? done : list)].sort((x, y) => ucN(y) - ucN(x))[0];
  if (!best) throw new Error(`no stored run on this App (sessions answered HTTP ${r.status}, ${list.length} runs, database ${d.inspireDatabase})`);
  return String(best.session_id);
}

export const spec = {
  id: 'REQ-512', title: 'Review rows: row actions, sortable headers, bulk bar', needs: [],
  route: () => '/',
  async steps(page, a) {
    const id = await pickSession(page, a);
    a._session = id;
    console.log(`REQ-512 run ${id}; served bundle: ${(await page.evaluate(async () => (await (await fetch('/')).text()).match(/assets\/[\w.-]+\.js/g)))?.join(',')}`);
    await page.goto(`${new URL(page.url()).origin}/#/review/${id}`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 90000 }).catch(() => {});
  },
  async expect(page, a) {
    const c = checks();
    const rows = page.locator('[data-use-case-row]');
    if (!(await c.visible(rows, `no use case rows for run ${a._session}`, 60000))) return c.failures;
    const n = await rows.count();
    // 1. row actions on the first row.
    const r0 = rows.first();
    c.ok(await r0.getByRole('button', { name: /^Build MVP/ }).count() > 0, 'row 1 has no Build MVP button');
    c.ok(await r0.getByRole('button', { name: /^(Re-generate|Generate) docs/ }).count() > 0, 'row 1 has no Generate docs button');
    c.ok(await r0.getByRole('button', { name: /^(Calculate value|Edit value)|value/i }).count() > 0, 'row 1 has no Calculate value / value control');
    // 2. sortable headers: first click ascending, second descending, one sorted at a time.
    for (const k of HEADS) {
      const head = page.locator(`[data-sort-head="${k}"]`).first();
      if (!(await head.count())) { c.ok(false, `sort header ${k} missing`); continue; }
      const click = () => head.evaluate((el) => { (el.matches('button') ? el : el.querySelector('button'))?.click(); });
      await click(); await page.waitForTimeout(300);
      c.ok((await sortOf(page, k)) === 'ascending', `${k}: first click is not aria-sort=ascending (${await sortOf(page, k)})`);
      for (const o of HEADS.filter((x) => x !== k)) c.ok(['none', null].includes(await sortOf(page, o)), `${k} sorted but ${o} is also marked sorted`);
      await click(); await page.waitForTimeout(300);
      c.ok((await sortOf(page, k)) === 'descending', `${k}: second click is not aria-sort=descending (${await sortOf(page, k)})`);
    }
    // 3. bulk bar: tick two rows, the same actions for 2.
    if (n < 2) { c.ok(false, `need 2 rows for the bulk bar, run has ${n}`); return c.failures; }
    for (let i = 0; i < 2; i += 1) await rows.nth(i).getByRole('checkbox').first().check({ timeout: 10000 });
    const bar = page.getByRole('toolbar', { name: 'Actions for the selected use cases' });
    if (await c.visible(bar, 'bulk bar did not appear after ticking 2 rows')) {
      const names = await bar.getByRole('button').allInnerTexts();
      for (const re of [/^Build MVP for 2/, /^(Calculate value for 2|A value run is going)/, /^(Re-generate|Generate) docs for 2/]) c.ok(names.some((t) => re.test(t.trim())), `bulk bar lacks ${re}: ${names.join('|')}`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
