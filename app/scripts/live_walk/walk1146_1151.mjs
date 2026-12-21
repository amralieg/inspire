// REQ-1151 (a built MVP App made from current dev opens with no 5xx and no console errors) and REQ-1146 (the dashboard opens with its MULTI parameter widget showing a real value: no sentinel, no error tiles).
// WALK_APP is the built MVP App URL. Optional --dash <url>: the dashboard page, walked the same way (REQ-1146).
// REQ-226 (Critical): when the Build Permission Required dialog shows, its grants name the App identity (a service principal id), never the admins group. --inspire <url> is the Inspire App to look at (the dialog is raised by Build MVP on a use case whose reads the App lacks); with no dialog on screen the row is AMBER, never PASS.
// Usage: --out <dir> [--dash <url>] [--inspire <url>] [--vp desktop|laptop]. One screenshot per row per viewport: shots/REQ-1151-<vp>.png, shots/REQ-1146-<vp>.png.
import { args, launch, openContext, settle, results, mark, since } from './walklib.mjs';

const a = args();
const res = results(a.out, { walk: 'req1146-1151' });
const browser = await launch();
const SENTINEL = /\b(__ALL__|__none__|null|undefined|NaN)\b/;
const ERROR_TILE = /(error|failed to (?:load|run)|unable to (?:load|run)|invalid parameter|something went wrong)/i;
const body = (page) => page.locator('body').innerText().then((t) => t.replace(/\n+/g, ' / '));

async function walkPage(page, log, url, id, viewport, extra) {
  const m = mark(log);
  const r = { id: `${id}_${viewport}`, viewport, url: url.split('?')[0], rag: 'PASS', notes: [] };
  try {
    const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    r.status = resp ? resp.status() : null;
    await settle(page, 6000);
    if (r.status >= 400) { r.rag = 'FAIL'; r.notes.push(`page answered ${r.status}`); }
    r.text = (await body(page)).slice(0, 1500);
    if (extra) await extra(page, r);
  } catch (e) { r.rag = 'FAIL'; r.notes.push(String(e.message).slice(0, 300)); }
  await page.screenshot({ path: `${a.out}/shots/${id}-${viewport}.png`, fullPage: false }).catch(() => {});
  Object.assign(r, since(log, m));
  const five = r.badResponses.filter((x) => /^5\d\d /.test(x));
  if (five.length || r.consoleErrors.length || r.pageErrors.length) { r.rag = 'FAIL'; r.notes.push(`5xx ${five.length}, console ${r.consoleErrors.length}, page errors ${r.pageErrors.length}`); }
  res.rows.push(r);
  console.log(JSON.stringify({ id: r.id, rag: r.rag, status: r.status, notes: r.notes, bad: r.badResponses.slice(0, 5), console: r.consoleErrors.slice(0, 3) }));
}

for (const viewport of a.vp ? [a.vp] : ['desktop', 'laptop']) {
  const { page, log } = await openContext(browser, { viewport, theme: 'light' });
  await walkPage(page, log, process.env.WALK_APP, 'REQ-1151', viewport);
  if (a.dash) {
    await walkPage(page, log, String(a.dash), 'REQ-1146', viewport, async (p, r) => {
      // Widget-bound (D-C80-01): the MULTI parameter widget must be on the page with a real value, no sentinel, and no error tile.
      const widget = await p.locator('[class*="parameter" i], [class*="filter" i], [data-testid*="param" i]').allInnerTexts().catch(() => []);
      r.widgets = widget.map((t) => t.replace(/\s+/g, ' ').slice(0, 200)).slice(0, 12);
      if (!r.widgets.length) { r.rag = 'FAIL'; r.notes.push('no parameter widget found on the page'); }
      if (r.widgets.some((t) => SENTINEL.test(t))) { r.rag = 'FAIL'; r.notes.push('a widget shows a sentinel'); }
      if (ERROR_TILE.test(r.text)) { r.rag = 'FAIL'; r.notes.push('an error tile shows on the page'); }
    });
  } else {
    res.rows.push({ id: `REQ-1146_${viewport}`, viewport, rag: 'NOT-RUN', notes: ['no --dash URL given'] });
  }
  if (a.inspire) {
    await walkPage(page, log, String(a.inspire), 'REQ-226', viewport, async (p, r) => {
      const dlg = await p.locator('[role="dialog"]').allInnerTexts().catch(() => []);
      const perm = dlg.find((t) => /Permission Required/i.test(t));
      if (!perm) { r.rag = 'AMBER'; r.notes.push('no Permission Required dialog on screen, grantee not checked live (unit test req226AppIdentityGrantee covers the builder)'); return; }
      r.dialog = perm.replace(/\s+/g, ' ').slice(0, 1200);
      const grantees = [...perm.matchAll(/\bTO\s+`([^`]+)`/gi)].map((m) => m[1]);
      r.grantees = grantees;
      if (!grantees.length) { r.rag = 'AMBER'; r.notes.push('dialog shows no GRANT ... TO line'); }
      else if (grantees.some((g) => /^(admins|users|account users)$/i.test(g)) || /\badmins\b[^.]{0,40}(group|grantee)/i.test(perm)) { r.rag = 'FAIL'; r.notes.push(`a group is the grantee: ${grantees.join(', ')}`); }
      else if (!/App identity|service principal|App /i.test(perm)) { r.rag = 'AMBER'; r.notes.push('grantee is not a group but the dialog does not name the App identity'); }
    });
  } else res.rows.push({ id: `REQ-226_${viewport}`, viewport, rag: 'NOT-RUN', notes: ['no --inspire URL given'] });
  await page.context().close();
}
res.save();
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
