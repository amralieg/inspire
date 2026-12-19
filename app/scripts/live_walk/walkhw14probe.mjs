// hw14 probe: what the installed App holds (served asset hash, sessions, builds, money) at both viewports, one home shot each.
// Read-only. Prints one JSON line per endpoint (first 600 chars) so the next walk can name a real session and use case.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const res = results(a.out, { walk: 'hw14probe' });
const get = (page, path) => page.evaluate(async (p) => { const r = await fetch(p, { credentials: 'include' }); const t = await r.text(); return { status: r.status, text: t.slice(0, 600) }; }, path);
const PATHS = ['/api/defaults', '/api/health', '/api/inspire/portfolio', '/api/inspire/results', '/api/inspire/implement/runs', '/api/inspire/implement/status', '/api/inspire/implement/money'];

const browser = await launch();
let red = 0;
for (const vp of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport: vp, theme: 'light' });
  const m = mark(log);
  await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 90000 }); await settle(page, 5000);
  for (const p of PATHS) { const r = await get(page, p); console.log(`PROBE ${vp} ${p} ${r.status} ${r.text.replace(/\s+/g, ' ')}`); }
  const own = since(log, m);
  const row = { id: `probe_${vp}`, viewport: vp, shot: `shots/probe_${vp}.png`, ...own };
  await page.screenshot({ path: `${a.out}/${row.shot}` }).catch(() => {});
  row.rag = !(own.consoleErrors || []).length && !(own.badResponses || []).length ? 'PASS' : 'FAIL'; if (row.rag === 'FAIL') red++;
  console.log(`${row.rag} ${row.id} console=${(own.consoleErrors || []).length} bad=${(own.badResponses || []).join(',')}`);
  res.rows.push(row); await context.close();
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
