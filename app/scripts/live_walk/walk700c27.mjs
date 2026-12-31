// REQ-700-c27 live walk: a finished run whose signal-column gate found tables with money, cost, location, case-id or email columns that no use case names
// shows the "Columns no use case uses" note on the results page, listing the same tables and columns the saved results hold (and SQL reads).
// Usage (submit_walk.py): walk700c27.mjs wk22 -- --session ID --database cat.schema --warehouse ID [--viewport desktop|laptop]
import { args, launch, openContext, settle, results, mark, since, APP, currentToken } from './walklib.mjs';

const a = args(); const out = a.out;
for (const k of ['session', 'database', 'warehouse']) if (!a[k]) throw new Error(`--${k} required`);
const res = results(out, { walk: 'REQ-700-c27', session: a.session, title: 'results page lists the tables and columns no use case uses' });

// What the saved results hold for this session: the same list the page must show.
async function savedGaps() {
  const q = new URLSearchParams({ inspire_database: a.database, warehouse_id: a.warehouse, session_id: a.session });
  const r = await fetch(`${APP}/api/inspire/results?${q}`, { headers: { Authorization: `Bearer ${currentToken()}` } });
  const j = await r.json().catch(() => ({}));
  const raw = j.results ?? j;
  const gaps = (typeof raw === 'string' ? JSON.parse(raw) : raw)?.signal_column_gaps || {};
  return { status: r.status, gaps };
}

const browser = await launch(); let red = 0;
const saved = await savedGaps();
res.savedGaps = saved.gaps;
for (const viewport of a.viewport ? [a.viewport] : ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const id = `REQ-700-c27_${viewport}`; const failures = []; const m = mark(log); let shown = {};
  try {
    await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    res.asset = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((e) => e.src.split('/').pop()).join(' '));
    // The note lives in Overview > Story; the results page opens on Use cases, so open Overview first.
    await page.getByRole('navigation', { name: 'Results sections' }).getByRole('tab', { name: /^Overview\b/ }).click({ timeout: 30000 }).catch(() => failures.push('Overview tab not found in the Results sections nav'));
    const note = page.locator('[data-signal-column-gaps]').first();
    await note.waitFor({ state: 'visible', timeout: 30000 }).catch(() => {});
    if (!(await note.isVisible().catch(() => false))) failures.push(`no "Columns no use case uses" note on the page (saved results hold ${Object.keys(saved.gaps).length} tables; results status ${saved.status})`);
    else {
      shown = await note.evaluate((el) => Object.fromEntries([...el.querySelectorAll('li')].map((li) => { const [t, c] = li.textContent.split(': '); return [t.trim(), (c || '').split(', ').map((x) => x.trim()).filter(Boolean)]; })));
      const want = JSON.stringify(Object.entries(saved.gaps).sort()); const got = JSON.stringify(Object.entries(shown).sort());
      if (want !== got) failures.push(`page lists ${got} but the saved results hold ${want}`);
      await note.scrollIntoViewIfNeeded().catch(() => {});
    }
  } catch (e) { failures.push(`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`); }
  const shot = `shots/REQ-700-c27_${viewport === 'desktop' ? '1440x900' : '1280x800'}.png`;
  await page.screenshot({ path: `${out}/${shot}` }).catch(() => {});
  const mine = since(log, m);
  const rag = !failures.length && !mine.consoleErrors.length && !mine.pageErrors.length && !mine.badResponses.length ? 'PASS' : 'FAIL';
  if (rag !== 'PASS') red++;
  console.log(`${rag} ${id} shown=${JSON.stringify(shown)} failures=${failures.join(' | ')} console=${mine.consoleErrors.length} page=${mine.pageErrors.length} bad=${mine.badResponses.join(',')}`);
  res.rows.push({ id, viewport, rag, failures, shown, shot, consoleErrors: mine.consoleErrors, pageErrors: mine.pageErrors, badResponses: mine.badResponses });
  await context.close();
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
