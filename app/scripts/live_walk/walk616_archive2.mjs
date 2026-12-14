// REQ-616 R03 (fix616e): the Archive message on an already archived run. Two pages of one session list the same runs; page 1 archives the first archivable run, then the
// stale page 2 clicks Archive on that same run. Records both responses (status and body) and the message the UI shows on page 2.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const VP = a.viewport || 'desktop';
const res = results(out, { walk: 'walk616_archive2', viewport: VP });
const browser = await launch(); const { context, page: p1, log } = await openContext(browser, { viewport: VP, theme: 'light' });
const p2 = await context.newPage(); const cap = [];
for (const [n, p] of [[1, p1], [2, p2]]) p.on('response', async (r) => { const u = new URL(r.url()); if (/runplans\/archive/.test(u.pathname)) cap.push({ page: n, status: r.status(), body: (await r.text().catch(() => '')).slice(0, 300) }); });
const m = mark(log);
for (const p of [p1, p2]) { await p.goto(`${APP}/#/runs`, { waitUntil: 'domcontentloaded' }); await settle(p, 4000); }
// Runs that an earlier walk archived are restored first (Show archived, Restore) so there is something archivable.
if (!(await p1.getByRole('button', { name: /^archive$/i }).filter({ visible: true }).count())) {
  await p1.getByLabel(/show archived/i).check().catch(() => {}); await settle(p1, 2000);
  await p1.getByRole('button', { name: /^restore$/i }).filter({ visible: true }).first().click().catch(() => {}); await settle(p1, 2500);
  await p1.getByLabel(/show archived/i).uncheck().catch(() => {});
  for (const p of [p1, p2]) { await p.goto(`${APP}/#/runs`, { waitUntil: 'domcontentloaded' }); await settle(p, 4000); }
}
const btn = (p) => p.getByRole('button', { name: /^archive$/i }).filter({ visible: true });
const n1 = await btn(p1).count(), n2 = await btn(p2).count();
if (!n1 || !n2) { res.rows.push({ id: `${VP}_R03`, verdict: 'NO-ARCHIVE-BUTTON', n1, n2 }); res.save(); await browser.close(); process.exit(0); }
await btn(p1).first().click(); await settle(p1, 3000);
await btn(p2).first().click(); await settle(p2, 3000);
const msgs = await p2.locator('[role=alert],[role=status],[class*=toast],[class*=banner],[class*=error],[class*=alert]').allInnerTexts().catch(() => []);
const body2 = (await p2.innerText('body')).replace(/\s+/g, ' ');
await p2.screenshot({ path: `${out}/shots/${VP}_R03_stale_archive.png` }).catch(() => {});
res.rows.push({ id: `${VP}_R03`, verdict: cap.some((c) => c.status === 409) ? 'PASS' : 'NO-409', responses: cap, uiMessages: msgs.slice(0, 5), alreadyArchivedShown: /already archived/i.test(body2), oldTextShown: /Cancel it first/i.test(body2), ...since(log, m) }); res.save();
console.log(JSON.stringify(cap), msgs.slice(0, 3));
res.save(); await browser.close();
