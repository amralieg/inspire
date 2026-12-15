// Work page rows of a generated MVP App: REQ-008 (Clear my queue), REQ-057 (closed records in Everything offer Reopen),
// REQ-058 (overdue rows first, due-first on every tab), REQ-064 (top bar and Work column filter with one label share one state), REQ-069 (Work tabs with counts, filters, Views).
// Usage: --genapp <generated App URL> [--rows REQ-008,REQ-057,...]. The walk token must be allowed on the generated App. Both screens (1440x900, 1280x800), one screenshot per row and screen.
// A row is PASS only when every check holds and the row's own console, page and 4xx/5xx logs are empty; a missing element is FAIL with the named cause.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since } from './walklib.mjs';
import { checks } from './rowwalk.mjs';

const a = args();
const ROWS = (a.rows || 'REQ-008,REQ-057,REQ-058,REQ-064,REQ-069').split(',');
if (!a.genapp) throw new Error('--genapp required');
const GEN = String(a.genapp).replace(/\/$/, '');
const res = results(a.out, { walk: 'walkwork_rows', genapp: GEN });
const browser = await launch();
const rowsOf = (page) => page.locator('.card--table tbody tr');
const today = () => new Date().toISOString().slice(0, 10);

// open the generated App and the Work page of its first use case (the nav link named Work, else the first #/<id>/work link)
async function openWork(page, window) {
  await page.goto(GEN + '/', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
  const link = page.locator('a[href*="/work"]').first();
  if (await link.count()) { await link.click(); } else { await page.getByRole('link', { name: /^Work/ }).first().click(); }
  await page.locator('[data-work], .card--table').first().waitFor({ timeout: 45000 });
  await settle(page, 3000);
  if (window) await page.getByRole('button', { name: window, exact: true }).first().click().catch(() => {});
  await settle(page, 1500);
}
const cell = async (page, header) => page.evaluate((h) => {
  const ths = [...document.querySelectorAll('.card--table thead th')]; const i = ths.findIndex((t) => t.innerText.trim().toLowerCase().startsWith(h));
  return i < 0 ? null : [...document.querySelectorAll('.card--table tbody tr')].map((r) => (r.children[i]?.innerText || '').trim());
}, header);

const specs = {
  'REQ-008': { title: 'Clear my queue closes only my open records and offers Undo', async run(page, c) {
    await openWork(page, 'Everything');
    const clear = page.locator('[data-clear-queue]');
    if (!(await c.visible(clear, 'Clear my queue button [data-clear-queue] not shown'))) return;
    c.ok((await clear.innerText()).trim() === 'Clear my queue', 'button wording is not "Clear my queue"');
    await clear.click(); await c.visible(page.locator('[data-clear-confirm]'), 'confirm step [data-clear-confirm] not shown');
    await page.locator('[data-clear-confirm]').click();
    c.ok(await page.locator('.toast button', { hasText: 'Undo' }).first().waitFor({ timeout: 30000 }).then(() => true, () => false), 'no Undo toast after Clear my queue');
    await settle(page, 2000);
    await page.getByRole('button', { name: 'My actions' }).first().click().catch(() => {});
    await settle(page, 2000);
    const status = (await cell(page, 'status')) || [];
    c.ok(!status.some((s) => /^(Open|New|In progress)/i.test(s)), `my queue still lists open rows: ${status.filter((s) => /^(Open|New|In progress)/i.test(s)).slice(0, 3).join(',')}`);
    await page.locator('.toast button', { hasText: 'Undo' }).first().click({ timeout: 5000 }).catch(() => {});
  } },
  'REQ-057': { title: 'Closed records in Everything offer Reopen', async run(page, c) {
    await openWork(page, 'Everything');
    const n = await page.locator('[data-row-reopen]').count();
    c.ok(n > 0, 'no closed row offers Reopen in the Everything window');
    if (n) { c.ok((await page.locator('[data-row-reopen]').first().innerText()).trim() === 'Reopen', 'the closed row button does not read Reopen'); await rowsOf(page).filter({ has: page.locator('[data-row-reopen]') }).first().click({ position: { x: 20, y: 10 } }).catch(() => {}); await settle(page, 1500); c.ok(await page.locator('dialog.drawer footer [data-reopen]').first().isVisible().catch(() => false), 'the drawer of a closed record has no Reopen'); }
  } },
  'REQ-058': { title: 'Overdue rows come first, due-first, on every Work tab', async run(page, c) {
    await openWork(page);
    const tabs = await page.locator('[role=tab][data-tab]').evaluateAll((l) => l.map((e) => e.getAttribute('data-tab')));
    c.ok(tabs.length >= 3, `expected the Work tabs, found ${tabs.length}`);
    const notes = [];
    for (const t of tabs) {
      await page.locator(`[role=tab][data-tab="${t}"]`).click(); await settle(page, 2000);
      const due = await cell(page, 'due'); const status = (await cell(page, 'status')) || [];
      if (!due || due.length < 2) { notes.push(`${t}:${due ? due.length : 'no Due column'} rows`); continue; }
      const days = due.map((d) => (/\d{4}-\d{2}-\d{2}/.exec(d) || [])[0] || ''); const T = today();
      const late = days.map((d, i) => !!d && d < T && !/^(Done|Dismissed|Closed)/i.test(status[i] || ''));
      const firstOnTime = late.indexOf(false); const lastLate = late.lastIndexOf(true);
      c.ok(lastLate < 0 || firstOnTime < 0 || lastLate < firstOnTime, `tab ${t}: an overdue row follows a row that is not overdue`);
      const lateDays = days.filter((d, i) => late[i]); c.ok(lateDays.every((d, i) => i === 0 || lateDays[i - 1] <= d), `tab ${t}: overdue rows are not in due order`);
      notes.push(`${t}:${due.length} rows, ${lateDays.length} overdue`);
    }
    writeFileSync(`${a.out}/req058_tabs.txt`, notes.join('\n'));
    c.ok(notes.some((n) => /, [1-9]\d* overdue/.test(n)), `no tab showed an overdue row, so the order is unproven (${notes.join('; ')})`);
  } },
  'REQ-064': { title: 'Top bar and Work column filter with one label share one state', async run(page, c) {
    await openWork(page);
    const bar = page.locator('section.fbar select, section.fbar [role=combobox], section.fbar button[aria-haspopup]');
    const nBar = await bar.count(); c.ok(nBar > 0, 'no filter control in the top bar (section.fbar)');
    if (!nBar) return;
    const barLabels = await page.locator('section.fbar label, section.fbar [aria-label]').evaluateAll((l) => l.map((e) => (e.getAttribute('aria-label') || e.innerText || '').trim()).filter(Boolean));
    writeFileSync(`${a.out}/req064_bar_labels.txt`, barLabels.join('\n'));
    const sel = page.locator('section.fbar select').first();
    if (await sel.count()) {
      const opt = await sel.locator('option').evaluateAll((o) => o.map((x) => x.value).filter(Boolean)); c.ok(opt.length > 0, 'top bar select has no option');
      const label = await sel.evaluate((s) => (s.getAttribute('aria-label') || s.closest('label')?.innerText || '').trim());
      await sel.selectOption(opt[0]); await settle(page, 2500);
      const colBtn = page.getByRole('button', { name: new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i') });
      c.ok(await colBtn.count() > 1 || (await page.locator('.card--table thead [aria-label*="ilter"], .card--table thead button').count()) > 0, `Work column filter for "${label}" not found`);
      const shown = await page.locator('.card--table thead').innerText().catch(() => '');
      writeFileSync(`${a.out}/req064_head.txt`, `${label}\n${opt[0]}\n${shown}`);
      const chips = await page.locator('.card--table thead [aria-pressed=true], .card--table thead .is-on, .card--table thead [data-active]').count();
      c.ok(chips > 0, `Work column filter does not show the top bar choice "${opt[0]}" for "${label}"`);
    } else c.ok(false, 'top bar has no <select> filter to drive; labels are in req064_bar_labels.txt');
  } },
  'REQ-069': { title: 'Work tabs with counts, filters and Views', async run(page, c) {
    await openWork(page);
    const tabs = await page.locator('[role=tab][data-tab]').evaluateAll((l) => l.map((e) => [e.getAttribute('data-tab'), e.innerText.replace(/\s+/g, ' ').trim()]));
    writeFileSync(`${a.out}/req069_tabs.txt`, JSON.stringify(tabs));
    const ids = tabs.map((t) => t[0]);
    for (const id of ['open', 'mine', 'all']) c.ok(ids.includes(id), `Work tab ${id} missing`);
    c.ok(tabs.filter((t) => /\d/.test(t[1])).length >= 3, 'Work tabs do not show counts');
    for (const [id] of tabs) { await page.locator(`[role=tab][data-tab="${id}"]`).click(); await settle(page, 1200); c.ok(await page.locator(`[role=tab][data-tab="${id}"][aria-selected=true]`).count() === 1, `tab ${id} did not become selected`); }
    await c.visible(page.locator('section.fbar, [data-tour=filters]'), 'filter bar not shown');
    const views = page.getByRole('button', { name: 'Views' }).first();
    if (await c.visible(views, 'Views button not shown')) { await views.click(); await settle(page, 1000); c.ok(await page.locator('[aria-expanded=true][aria-label="Views"]').count() === 1, 'Views menu did not open'); await page.keyboard.press('Escape').catch(() => {}); }
  } },
};

for (const viewport of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  for (const id of ROWS) {
    const spec = specs[id]; const c = checks(); const m = mark(ctx.log);
    const row = { id: `${id}_${viewport}`, req: id, viewport, title: spec.title };
    try { await spec.run(ctx.page, c); } catch (e) { c.failures.push(`step failed: ${String(e.message).split('\n')[0].slice(0, 220)}`); }
    row.failures = c.failures; row.shot = `shots/${id}_${viewport}.png`; row.url = ctx.page.url().replace(GEN, '');
    await ctx.page.screenshot({ path: `${a.out}/${row.shot}` }).catch((e) => { row.shotError = e.message.slice(0, 100); });
    Object.assign(row, since(ctx.log, m));
    row.rag = !row.failures.length && !row.consoleErrors.length && !row.pageErrors.length && !row.badResponses.length ? 'PASS' : 'FAIL';
    res.rows.push(row); res.save(); console.log(`${row.rag} ${row.id} ${row.failures.join(' | ')} bad=${row.badResponses.join(',')}`);
  }
  await ctx.context.close();
}
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
