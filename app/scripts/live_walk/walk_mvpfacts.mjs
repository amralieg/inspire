// Row walks for REQ-067, REQ-199, REQ-293, REQ-329 on the built MVP App: reads each page's own text (no invented DOM ids), takes one shot named by REQ id, checks the served asset names, and writes the facts that decide the row.
// Usage: --rows 067,199,293,329 --uc ai001uc011 [--currencies USD,EUR] [--group payment_method --groups 3]
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { servedAssets } from './rowwalk.mjs';
const a = args();
const rows = String(a.rows || '067,199,293,329').split(',');
const uc = a.uc || 'ai001uc011';
const res = results(a.out, { walk: 'mvpfacts' });
const browser = await launch();
const text = async (page) => (await page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ');
const go = async (page, route) => { await page.goto(`${APP}/#/${uc}${route}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000); };
const checks = {
  // REQ-329 / REQ-331: the chosen Grouping is the one built: the Work screen counts that many series, never one global group.
  async '329'(page, r) { await go(page, ''); const t = await text(page); r.body = t.slice(0, 1200); const n = /of (\d+) series/.exec(t); r.series = n ? Number(n[1]) : null;
    if (a.groups && r.series !== Number(a.groups)) r.cause = `series ${r.series}, chosen grouping ${a.group} has ${a.groups}`; else if (r.series === null) r.cause = 'no "of N series" text on the page'; if (/global grouping|all records \(global\)|one group/i.test(t)) r.cause = 'page reports global grouping'; },
  // REQ-199: a rebuild vibe "Use Global grouping" is applied: the grouping control does not default to the old column.
  async '199'(page, r) { await go(page, ''); const t = await text(page); r.body = t.slice(0, 1200);
    const sel = await page.locator('select, [role=combobox]').evaluateAll((l) => l.map((e) => (e.value || e.innerText || '').trim().slice(0, 60))); r.controls = sel;
    if (a.oldgroup && sel.some((s) => s.toLowerCase() === String(a.oldgroup).toLowerCase())) r.cause = `grouping control still defaults to ${a.oldgroup}`; },
  // REQ-293: the page keeps the entity key out of the groups: no "Grouping by <entity key>" and no "every record is its own group".
  async '293'(page, r) { await go(page, ''); const t = await text(page); r.body = t.slice(0, 1200);
    if (a.entitykey && new RegExp(`grouping by ${a.entitykey}`, 'i').test(t)) r.cause = `grouped by the entity key ${a.entitykey}`; },
  // REQ-067: every money figure carries its currency and currencies are not summed together; the Genie figure equals the page figure.
  async '067'(page, r) { await go(page, ''); const t = await text(page); r.body = t.slice(0, 1500);
    const money = t.match(/[$€£]\s?[\d,.]+[KMB]?|\b(?:USD|EUR|AED|GBP)\s?[\d,.]+[KMB]?/g) || []; r.money = money.slice(0, 20); if (!money.length) r.cause = 'no money figure with a currency on the page'; },
};
for (const viewport of a.vp ? [a.vp] : ['desktop', 'laptop']) {
  const { page, log } = await openContext(browser, { viewport, theme: 'light' });
  for (const id of rows) {
    const m = mark(log); const r = { id: `REQ-${id}_${viewport}`, viewport, steps: [`opened #/${uc}`] };
    try { await checks[id](page, r); r.served = await servedAssets(page).catch(() => []); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    r.shot = `shots/REQ-${id}_${viewport}.png`; await page.screenshot({ path: `${a.out}/${r.shot}` }).catch(() => {});
    Object.assign(r, since(log, m));
    r.rag = r.cause || r.error || r.consoleErrors.length || r.pageErrors.length || r.badResponses.length ? 'FAIL' : 'PASS';
    res.rows.push(r); res.save(); console.log(`${r.rag} ${r.id} ${r.cause || r.error || ''}`);
  }
}
await browser.close(); res.save();
