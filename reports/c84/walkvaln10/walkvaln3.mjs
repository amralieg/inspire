// C72-VALUE-NODATA live walk: Review > Calculate value at stake > Data step finds rows, Next enables, the wizard leaves the Data step.
// Usage: [--session <run id>] [--count 3]. Without --session, the first run on the Review list that has use cases is used.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
import { recordsCounted } from './valnodata_count.mjs';

const VALUE_BUTTON = /^\s*\+?\s*(Calculate value|Edit value|Calculate again)/;
const a = args();
const out = a.out;
const count = Number(a.count) || 3;
const res = results(out, { walk: 'C72-VALUE-NODATA-n10' });
const browser = await launch();
let red = 0;

async function pickSession(page) {
  if (a.session) return [a.session];
  let list = [];
  const grab = async (r) => { try { if (/\/api\/inspire\/sessions(\?|$)/.test(r.url())) { const j = JSON.parse(await r.text()); if (j.sessions?.length) list = j.sessions; } } catch { /* body gone */ } };
  page.on('response', grab);
  for (const route of ['#/review', '#/runs', '#/home']) {
    await page.goto(`${APP}/${route}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await settle(page, 5000);
    if (list.length) break;
  }
  page.off('response', grab);
  await page.screenshot({ path: `${out}/shots/sessions_list.png` }).catch(() => {});
  const ids = list.map((s) => String(s.session_id || s.id)).filter(Boolean);
  console.log('SESSIONS', list.length, JSON.stringify(list.slice(0, 12).map((s) => [s.session_id || s.id, s.status || s.state, s.completed_percent])));
  return ids.slice(0, 10);
}

const OPEN = (page, t) => page.locator('div,li,tr,article').filter({ has: page.getByText(t, { exact: true }) }).filter({ has: page.getByRole('button', { name: VALUE_BUTTON }) }).last().getByRole('button', { name: VALUE_BUTTON }).first();
async function titlesOf(page, id) {
  await page.goto(`${APP}/#/review/${id}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await settle(page, 2500);
  const boxes = page.getByRole('checkbox', { name: /^Select / });
  if (!(await boxes.first().waitFor({ timeout: 25000 }).then(() => true).catch(() => false))) return [];
  const names = await boxes.evaluateAll((e) => e.map((x) => x.getAttribute('aria-label')));
  const out2 = [];
  for (const n of names.map((x) => x.replace(/^Select\s+/, ''))) { if (await OPEN(page, n).count()) out2.push(n); if (out2.length >= 4) break; }
  return out2;
}
async function walkUc(page, log, session, t, id) {
  const row = { id, session, uc: t, failures: [] };
  try {
    await OPEN(page, t).click();
    const d = page.locator('[role=dialog]');
    await d.waitFor({ timeout: 20000 });
    // A use case that already holds a value opens the Edit value dialog first: Recalculate opens the wizard.
    if (!(await d.locator('[data-wizard-page]').count())) { const rc = d.getByRole('button', { name: /^Recalculate/ }).first(); if (await rc.count()) await rc.click(); }
    await d.locator('[data-wizard-page="data"]').waitFor({ timeout: 90000 }).catch(() => row.failures.push('Data step never rendered'));
    await page.waitForTimeout(3000);
    const txt = (await d.innerText()).replace(/\s+/g, ' ');
    // The scope box holds the record count; the header chip reads 0 until a scope is chosen (unknown, not empty).
    const scope = await d.locator('[data-scope-facts]').first().innerText().catch(() => '');
    row.recordsCounted = recordsCounted(txt, scope);
    row.scopeText = scope.replace(/\s+/g, ' ').slice(0, 200);
    row.dataText = txt.slice(0, 260);
    await page.screenshot({ path: `${out}/shots/${id}_data.png` });
    if (row.recordsCounted === 0) { row.empty = true; row.failures.push('table holds 0 rows in this workspace: not valid evidence for the fix'); }
    const next = d.getByRole('button', { name: /^Next/ }).first();
    await page.waitForFunction(() => { const b = [...document.querySelectorAll('[role=dialog] button')].find((x) => /^Next/.test(x.textContent.trim())); return b && !b.disabled; }, null, { timeout: 30000 }).catch(() => row.failures.push('Next stayed disabled'));
    if (!(await next.isDisabled().catch(() => true))) {
      await next.click(); await page.waitForTimeout(6000);
      row.reachedStep = (await d.locator('ol[aria-label=Steps] li[aria-current=step]').innerText().catch(() => '?')).replace(/\s+/g, ' ').trim();
      if (await d.locator('[data-wizard-page="data"]').count()) row.failures.push(`still on Data step after Next (${row.reachedStep})`);
      if (await d.locator('[role=alert]').count()) row.failures.push('error alert after Next');
      const fb = await d.locator('[data-fallback-notice]').first().innerText().catch(() => '');
      row.notice = fb.slice(0, 200);
      if (/found no/i.test(fb)) row.failures.push('plan says it found no records');
    }
  } catch (e) { row.failures.push(`step failed: ${String(e.message).split('\n')[0].slice(0, 200)}`); }
  row.shot = `shots/${id}.png`;
  await page.screenshot({ path: `${out}/${row.shot}` }).catch(() => {});
  Object.assign(row, { consoleErrors: log.consoleErrors.slice(), pageErrors: log.pageErrors.slice(), badResponses: log.badResponses.slice() });
  row.rag = row.empty ? 'EMPTY' : (!row.failures.length && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL');
  log.consoleErrors.length = 0; log.pageErrors.length = 0; log.badResponses.length = 0;
  console.log(`${row.rag} ${id} session=${session} uc="${t}" rows=${row.recordsCounted} step=${row.reachedStep} failures=${row.failures.join(' | ')}`);
  return row;
}
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  let real = 0, tried = 0;
  try {
    for (const sid of await pickSession(page)) {
      if (real >= count || tried >= 16) break;
      for (const t of await titlesOf(page, sid)) {
        if (real >= count || tried >= 16) break;
        tried++;
        await page.goto(`${APP}/#/review/${sid}`, { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await settle(page, 2000);
        await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 }).catch(() => {});
        const row = await walkUc(page, log, sid, t, `VALNODATA_${viewport}_${tried}`);
        row.viewport = viewport; res.rows.push(row);
        if (!row.empty) { real++; if (row.rag !== 'PASS') red++; }
      }
    }
  } catch (e) { res.rows.push({ id: `VALNODATA_${viewport}`, viewport, rag: 'FAIL', failures: [`harness: ${String(e.message).slice(0, 200)}`] }); red++; }
  if (real < count) { console.log(`SHORT ${viewport}: only ${real} use cases with rows found of ${tried} tried`); red++; }
  res.save();
  await context.close();
}
await browser.close();
res.save();
process.exit(red ? 1 : 0);
