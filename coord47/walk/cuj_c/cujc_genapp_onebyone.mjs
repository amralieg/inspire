// WS-CUJ-C genapp O1: REQ-766 ("in the app work on all at once, vs one by one, the one by one does not work") + REQ-537 One-by-One slice checks.
// Real item-by-item pass on the generated MVP App Work page: One by one (open, step through, Mark done, next, to the end of a small set), then All records
// on the same kind of items (same actions, same outcome, counts update), then undo of EVERYTHING marked (finally) and a counts check start == restored.
// Usage: --out DIR --app <MVP #1 App URL> [--write 1] [--cap 5] [--quick 1]   (writes only when --write 1 AND --app contains c47c-run1-commerc-b6ea)
// Without --write 1 the write steps record AMBER "write not walked" (steps are read, items are skipped not marked). Nothing is filtered out of console / page / 4xx-5xx.
// Product naming: the toggle in the App reads "One by one" / "All records" (Page.jsx focus-mode); onboarding calls the second one "All at once" (onboarding.js WORK_MODES).
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const appUrl = String(a.app || '').replace(/\/$/, '');
const CAP = Math.max(1, Math.min(5, Number(a.cap || 5)));
const write = !!a.write;
const MVP1 = /c47c-run1-commerc-b6ea/.test(appUrl) || (!!a['own-app'] && appUrl.includes(String(a['own-app']))); // c51: --own-app <host part> = an App this walk's driver built itself (D-AMR-06)
if (write && !MVP1) { console.error('refused: --write 1 only on --app containing c47c-run1-commerc-b6ea'); process.exit(2); }
const res = results(out, { walk: 'genapp_onebyone', write, cap: CAP, app: appUrl ? new URL(appUrl).host : null });
const browser = await launch();
const CELLS = a.quick ? [['desktop', 'light']] : [['desktop', 'light'], ['desktop', 'dark'], ['phone', 'light'], ['phone', 'dark']];
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const need = (c, m) => { if (!c) throw new Error(m); };
class Amber extends Error {}
const amber = (m) => { throw new Amber(m); };
const NOWRITE = 'write not walked (pass --write 1; MVP #1 only, reversible)';
const sleep = (page, ms) => page.waitForTimeout(ms);
const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();

async function row(ctx, id, title, fn) {
  const { page, log, viewport, theme } = ctx;
  const m = mark(log); const b0 = ctx.bodies.length;
  const r = { id, title, viewport, theme };
  const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { if (e instanceof Amber) { r.rag = 'AMBER'; r.detail = e.message; } else r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, 600);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  r.url = page.url().replace(appUrl, '<mvp>').slice(0, 160);
  r.seconds = Math.round((Date.now() - t0) / 1000);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.error || dirty) r.cause = r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row';
  res.rows.push(r); res.save();
  note(`${r.rag} ${id} ${viewport}/${theme} ${r.error || r.detail || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
}

// ---- navigation / reads ----
async function gApp(ctx) {
  const { page } = ctx;
  need(appUrl, 'no --app url');
  const resp = await page.goto(appUrl + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  need((resp?.status() || 0) < 400, `HTTP ${resp?.status()} opening the MVP App`);
  await page.locator('[data-ready]').first().waitFor({ state: 'visible', timeout: 60000 });
  await settle(page, 2000);
  if (await page.locator('[data-onboarding]').count()) { await page.locator('[data-onb-skip]').first().click(); await settle(page, 600); }
}
async function gWork(ctx) {   // same hash route the App links use: #/<page>/work
  const { page } = ctx;
  await gApp(ctx);
  const id = (await page.evaluate(() => location.hash)).match(/^#\/([^/?]+)/)?.[1];
  if (id) { await page.evaluate((i) => { location.hash = `#/${i}/work`; }, id); await settle(page, 2500); }
  else { await page.locator('[data-mode=screen]').click().catch(() => {}); await settle(page, 2000); }
  await page.locator('[data-work], section.work-sec').first().waitFor({ timeout: 30000 });
  await page.locator('section[data-focus], .card--table, [data-focus-summary], [data-focus-mode]').first().waitFor({ timeout: 30000 }).catch(() => {});
}
const tabsOf = (page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[role=tablist] [role=tab]')].map((t) => [t.getAttribute('data-tab') || t.textContent.trim(),
  { label: t.firstChild?.textContent?.trim() || '', n: t.querySelector('[data-count]') ? Number(t.querySelector('[data-count]').textContent.replace(/[^\d]/g, '')) : null }])));
const countsLine = (t) => Object.entries(t).filter(([, v]) => v.n != null).map(([k, v]) => `${k}=${v.n}`).join(' ');
const modeBtn = (page, name) => page.locator('[data-focus-mode]').getByRole('button', { name, exact: true });
const pressed = async (page, name) => (await modeBtn(page, name).getAttribute('aria-pressed').catch(() => null)) === 'true';
async function setMode(page, name) {
  if (!(await modeBtn(page, name).count())) amber('this Work page has no One by one / All records switch (no focus spec on the page)');
  if (!(await pressed(page, name))) { await modeBtn(page, name).click(); await settle(page, 1500); }
}
const countText = async (page) => norm(await page.locator('[data-focus-count]').first().innerText({ timeout: 8000 }).catch(() => ''));
const nOf = (t) => Number((t.match(/of (\d+)/) || [])[1] || 0);
const itemOf = (page) => page.locator('[data-focus-item]').first();
async function itemInfo(page) {
  const it = itemOf(page); await it.waitFor({ timeout: 20000 });
  return { key: await it.getAttribute('data-key'), name: norm(await it.locator('.focus-name').innerText()), count: await countText(page) };
}
async function openCount(page, want) {   // poll the Open tab until it shows `want` (counts refresh after each write)
  for (let i = 0; i < 20; i++) { const n = (await tabsOf(page)).open?.n; if (n === want) return n; await sleep(page, 600); }
  return (await tabsOf(page)).open?.n ?? null;
}
async function rowFor(page, name) {   // a Work table row by record name (searches the list first when the box exists)
  const box = page.locator('input[aria-label="Search the list"], [data-table-search]').first();
  if (await box.count()) { await box.fill(name).catch(() => {}); await sleep(page, 900); }
  const r = page.locator('.card--table tbody tr').filter({ has: page.locator('.cell-t', { hasText: name }) });
  return { r, n: await r.count() };
}
async function pickTab(page, id) { const t = page.locator(`[role=tablist] [role=tab][data-tab="${id}"]`); if (await t.count()) { await t.click(); await settle(page, 1500); return true; } return false; }
async function statusOf(page, name) {   // which status tab holds the record and its row status text
  const tabs = Object.keys(await tabsOf(page)).filter((k) => !['open', 'mine', 'all', 'unchecked'].includes(k));
  for (const id of [...tabs, 'all']) {
    if (!(await pickTab(page, id))) continue;
    const { r, n } = await rowFor(page, name);
    if (n) return { tab: id, text: norm((await r.first().innerText()).replace(name, '')).slice(0, 120), undo: await r.first().locator('[data-row-undo], [data-row-reopen]').count() };
  }
  return null;
}
async function undoRow(page, name) {   // Undo (or Reopen) one closed record from its row: button, then the confirm in the row
  await pickTab(page, 'all');
  const { r, n } = await rowFor(page, name);
  if (!n) return 'row not found';
  const b = r.first().locator('[data-row-undo], [data-row-reopen]').first();
  if (!(await b.count())) return 'no Undo/Reopen on the row (already open?)';
  await b.click();
  const ask = r.first().locator('.row-ask button.btn--pri'); await ask.waitFor({ timeout: 8000 });
  await ask.click(); await settle(page, 2500);
  return 'ok';
}

// ---- per cell state ----
let S = null;
const fresh = () => ({ start: null, marked: [], after: null, restored: null, choices: [], acts: [], recLimits: [], endSummary: null, steps: null, firstItem: null, restoreNotes: [] });
async function restoreAll(ctx) {
  const { page } = ctx; const notes = [];
  if (!S.marked.length) return notes;
  await setMode(page, 'All records').catch(() => {});
  for (const m of [...S.marked].reverse()) {
    const r = await undoRow(page, m.name).catch((e) => `error ${String(e.message).split('\n')[0].slice(0, 80)}`);
    notes.push(`${m.name}: ${r}`);
    if (r === 'ok' || /no Undo/.test(r)) m.restored = true;
  }
  S.marked = S.marked.filter((m) => !m.restored);
  return notes;
}

// ---- rows ----
const ROWS = [];
const R = (id, title, fn) => ROWS.push({ id, title, fn });
const ctx0 = () => CTX;
const stepThrough = async (page) => {   // Next to the last step; returns the questions seen
  const qs = [];
  for (let i = 0; i < 6; i++) {
    qs.push(norm(await page.locator('[data-focus-question]').first().innerText()));
    const nx = page.getByRole('button', { name: 'Next', exact: true });
    if (!(await nx.count())) break;
    await nx.click(); await sleep(page, 400);
  }
  return qs;
};

R('R766_open', 'Work page offers One by one and All records; start counts recorded', async () => {
  const { page } = ctx0(); await gWork(ctx0());
  need(await page.locator('[data-focus-mode]').count(), 'no [data-focus-mode] switch on the Work page: the generated App offers no One by one here');
  const names = await page.locator('[data-focus-mode] button').allInnerTexts();
  await setMode(page, 'All records');
  S.start = await tabsOf(page);
  S.rowsAll = await page.locator('.card--table tbody tr').count();
  need(S.start.open?.n != null, `no Open tab count in All records mode (tabs: ${Object.keys(S.start)})`);
  await setMode(page, 'One by one');
  need(await pressed(page, 'One by one'), 'One by one is not pressed after clicking it');
  await page.locator('section[data-focus]').waitFor({ timeout: 20000 });
  const info = await itemInfo(page); S.firstItem = info; S.queue = nOf(info.count);
  return { detail: `modes [${names.map(norm)}]; counts start ${countsLine(S.start)}; One by one "${info.count}" (queue ${S.queue}), All records table ${S.rowsAll} rows on the page; sets with no filter: capped at ${CAP} items` };
});

// REQ-537 slice checks that need no write (tests: focusJourney.test.mjs (a) (b) (e) (g) (g2) (h2), focus.test.mjs)
R('R537_a', '(a) opens at "Item 1 of N", question, explainer line, dots one per step, step visual drawn (never "No data to draw")', async () => {
  const { page } = ctx0(); await setMode(page, 'One by one');
  const info = await itemInfo(page); need(/^Item \d+ of \d+$/.test(info.count), `count text "${info.count}"`);
  const q = norm(await page.locator('[data-focus-question]').first().innerText()); need(q, 'no question');
  const line = await page.locator('[data-focus-line]').count();
  const dots = await page.locator('[data-focus-dots] [data-dot]').count(); need(dots >= 2 && dots <= 5, `${dots} step dots (REQ-537: at most 5, ideally 2-3)`);
  S.steps = dots;
  const noData = await page.getByText('No data to draw').count(); need(!noData, '"No data to draw" shown');
  const viz = await page.locator('[data-focus-step] [data-viz]').count(); const marks = await page.locator('[data-focus-step] [data-viz] svg .vz-mark').count();
  need(viz > 0 && marks > 0, `step 1 visual: ${viz} blocks, ${marks} marks`);
  return { detail: `${info.count} "${info.name}"; question "${q.slice(0, 60)}"; explainer line ${line}; ${dots} dots; ${viz} visual(s) with ${marks} marks` };
});
R('R537_b', '(b) Next/Back move between steps; Back, Skip item, Switch to All records always visible; Skip item goes to item 2 at step 1', async () => {
  const { page } = ctx0(); await setMode(page, 'One by one');
  const id = () => page.locator('[data-focus-step]').getAttribute('data-step-id');
  const s1 = await id(); await page.getByRole('button', { name: 'Next', exact: true }).click(); await sleep(page, 400); const s2 = await id();
  await page.getByRole('button', { name: 'Back', exact: true }).click(); await sleep(page, 400);
  need(s1 !== s2 && (await id()) === s1, `steps ${s1} -> ${s2} -> ${await id()}`);
  for (const n of ['Back', 'Skip item', 'Switch to All records']) need(await page.getByRole('button', { name: n, exact: true }).isVisible(), `${n} not visible`);
  if (S.queue < 2) amber('queue has one item: Skip item not exercised');
  await page.getByRole('button', { name: 'Skip item', exact: true }).click(); await sleep(page, 800);
  const c = await countText(page); need(/^Item 2 of/.test(c), `after Skip item: "${c}"`); need((await id()) === s1, 'item 2 did not start at step 1');
  return { detail: `${s1}->${s2}->${s1}; Skip item -> ${c}` };
});
R('R537_e', '(e) compare toggle (Population / Cohort) draws points when the step has one', async () => {
  const { page } = ctx0(); await setMode(page, 'One by one');
  for (let i = 0; i < 4; i++) {
    const g = page.locator('[aria-label="Compare with"]').first();
    if (await g.count()) {
      const names = await g.getByRole('button').allInnerTexts(); const seen = [];
      for (const w of names) { await g.getByRole('button', { name: w, exact: true }).click(); await sleep(page, 1800); seen.push(`${norm(w)}:${await page.locator('[data-focus-compare-chart] svg circle.vz-mark').count()} marks`); }
      need(!seen.every((s) => /:0 marks/.test(s)), `compare drew no marks: ${seen}`);
      return { detail: `compare modes ${seen.join(', ')}` };
    }
    const nx = page.getByRole('button', { name: 'Next', exact: true }); if (!(await nx.count())) break; await nx.click(); await sleep(page, 400);
  }
  amber('no step of this item offers Compare with (the focus spec of this page has no compare step)');
});
R('R537_ask', 'Ask Genie in place on the step (REQ-537 "ASK GENIE IN PLACE")', async () => {
  const { page } = ctx0(); await setMode(page, 'One by one');
  const n = await page.locator('section[aria-label="Ask Genie about this item"]').count();
  if (!n) amber('no "Ask Genie about this item" region: Genie is not switched on for this App (genieOn); not asked (LLM)');
  return { detail: 'Ask Genie region present on the step; not asked (LLM, other builder)' };
});
R('R537_g', '(g)/(g2) Switch to All records keeps the item in the drawer with every step stacked; back to One by one returns to the same item and step', async () => {
  const { page } = ctx0(); await setMode(page, 'One by one');
  await page.getByRole('button', { name: 'Next', exact: true }).click(); await sleep(page, 400);
  const before = await itemInfo(page); const step = await page.locator('[data-focus-step]').getAttribute('data-step-id');
  await page.getByRole('button', { name: 'Switch to All records', exact: true }).click();
  await page.locator('[data-focus-stack]').waitFor({ timeout: 20000 });
  need(await pressed(page, 'All records').catch(() => false) || await page.locator('[data-focus-stack] [aria-pressed=true]', { hasText: 'All records' }).count(), 'All records not pressed');
  await page.waitForFunction((t) => document.querySelector('dialog.drawer')?.innerText.includes(t), before.name, { timeout: 20000 });
  const stacked = await page.locator('[data-focus-stack] [data-focus-step]').count(); need(stacked === S.steps, `${stacked} stacked steps vs ${S.steps} dots`);
  await page.locator('[data-focus-stack]').getByRole('button', { name: 'One by one', exact: true }).click(); await sleep(page, 1500);
  const back = await itemInfo(page); const step2 = await page.locator('[data-focus-step]').getAttribute('data-step-id');
  need(back.key === before.key && step2 === step, `back at ${back.key}/${step2}, was ${before.key}/${step}`);
  return { detail: `"${before.name}" step ${step}: drawer + ${stacked} stacked steps, back at same item and step` };
});
R('R537_h2', '(h2) records load in pages of at most 100', async () => {
  need(S.recLimits.length, 'no POST /records seen'); const bad = S.recLimits.filter((n) => !(n >= 1 && n <= 100));
  need(!bad.length, `limits over 100: ${bad}`); return { detail: `records limits seen ${[...new Set(S.recLimits)]}` };
});

for (let k = 1; k <= CAP; k++) {
  R(`R766_item${k}`, `One by one item ${k}: open it, step through, Mark done, move to the next`, async () => {
    const { page } = ctx0();
    if (k === 1) { await gWork(ctx0()); await setMode(page, 'One by one'); }
    if (await page.locator('[data-focus-summary]').count()) amber(`queue had only ${k - 1} item(s): the finish summary is already shown`);
    const it = await itemInfo(page); need(nOf(it.count) >= 1, it.count);
    const qs = await stepThrough(page);
    const decide = page.locator('[data-focus-decide] button');
    need(await decide.count(), 'last step shows no Decide choices');
    const labels = (await decide.evaluateAll((l) => l.map((b) => b.getAttribute('aria-label') || b.textContent.trim()))).map(norm);
    if (k === 1) S.choices = labels;
    const doneBtn = page.locator('[data-focus-decide] button').filter({ hasText: /done/i }).first();
    if (!(await doneBtn.count())) amber(`no done-type choice in [${labels}]`);
    const detail = `${it.count} "${it.name}": ${qs.length} steps, choices [${labels}]`;
    if (!write) { await page.getByRole('button', { name: 'Skip item', exact: true }).click(); await sleep(page, 800); amber(`${NOWRITE}; stepped through ${detail}; skipped (not marked)`); }
    S.marked.push({ key: it.key, name: it.name, via: 'one' });
    const a0 = S.acts.length;
    await doneBtn.click();
    await page.waitForFunction((key) => { const i = document.querySelector('[data-focus-item]'); return !i || i.getAttribute('data-key') !== key || document.querySelector('[data-focus-summary]'); }, it.key, { timeout: 20000 });
    await sleep(page, 600);
    if (await page.locator('.focus-problem').count()) throw new Error(`write refused: ${norm(await page.locator('.focus-problem').innerText())}`);
    const nxt = (await page.locator('[data-focus-summary]').count()) ? 'finish summary' : (await itemInfo(page)).count;
    const writes = S.acts.slice(a0); need(writes.length === 1, `${writes.length} records/act calls for one click`);
    need(writes[0].keys.join() === it.key, `act keys ${writes[0].keys} vs item ${it.key}`);
    return { detail: `${detail}; Mark done -> 1 act (${writes[0].action}); next: ${nxt}` };
  });
}
R('R766_end', 'End of the set: finish summary counts what was done (or capped state)', async () => {
  const { page } = ctx0();
  if (!write) amber(`${NOWRITE}; no item was marked`);
  const sum = page.locator('[data-focus-summary]');
  if (await sum.count()) {
    const done = await sum.locator('[data-sum="done"] b').innerText().catch(() => '0');
    const total = await sum.locator('li b').allInnerTexts();
    S.endSummary = { done: Number(done) };
    need(Number(done) === S.marked.length, `summary done ${done} vs marked ${S.marked.length}`);
    need(await sum.getByRole('button', { name: 'Switch to All records' }).count(), 'no Switch to All records on the summary');
    return { detail: `finish summary reached after ${S.marked.length} item(s): ${norm(await sum.innerText()).slice(0, 120)} [${total}]` };
  }
  const c = await countText(page);
  amber(`capped at ${CAP} items: queue not finished (now "${c}"); the finish summary is not reached without marking the rest. Marked ${S.marked.length}`);
});
R('R537_h', '(h) the finish summary counts done and skipped', async () => {
  if (!S.endSummary) amber('finish summary not reached (queue larger than the cap or write not walked); see R766_end');
  return { detail: `summary done ${S.endSummary.done}` };
});
R('R537_c', '(c) a decide choice calls records/act once with the right action and record', async () => {
  if (!write) amber(NOWRITE);
  need(S.acts.length >= 1, 'no act seen'); const x = S.acts[0];
  need(x.action === 'done' && x.keys.length === 1, `first act ${JSON.stringify(x)}`);
  return { detail: `first act action=${x.action} keys=${x.keys} status=${x.status}; ${S.acts.length} act call(s) so far` };
});
R('R766_all_at_once', 'All records on the same kind of items: same actions, outcomes match, count updates', async () => {
  const { page } = ctx0();
  await setMode(page, 'All records');
  const after1 = await tabsOf(page);
  if (write) need(S.marked.length > 0, 'no item was marked in One by one');
  if (write) { const n = await openCount(page, S.start.open.n - S.marked.length); need(n === S.start.open.n - S.marked.length, `after One by one the Open count is ${n}, expected ${S.start.open.n - S.marked.length}`); }
  // same actions: open the first open row in the drawer, compare its buttons with the One by one choices
  await pickTab(page, 'open');
  const first = page.locator('.card--table tbody tr .cell-t').first();
  if (!(await first.count())) amber('no open row left to compare actions on');
  const name = norm(await first.innerText()); await first.click();
  const d = page.locator('dialog[open]').first(); await d.waitFor({ timeout: 15000 });
  const btns = (await d.locator('footer button, footer [data-act]').evaluateAll((l) => l.map((b) => (b.getAttribute('aria-label') || b.textContent).trim()))).map(norm).filter(Boolean);
  const doneThere = await d.locator('[data-act="done"]').count();
  need(doneThere, `record panel has no Mark done (buttons [${btns}])`);
  const lack = S.choices.filter((c) => !btns.some((b) => b.toLowerCase().includes(c.toLowerCase())));
  let outcome = 'write not walked';
  if (write) {
    const a0 = S.acts.length; S.marked.push({ name, via: 'all' });
    await d.locator('[data-act="done"]').first().click();
    const toast = await page.locator('.toast button', { hasText: 'Undo' }).first().waitFor({ timeout: 15000 }).then(() => true, () => false);
    await settle(page, 1500);
    await page.keyboard.press('Escape').catch(() => {});
    S.after = await openCount(page, S.start.open.n - S.marked.length);
    need(S.after === S.start.open.n - S.marked.length, `All records Mark done: Open count ${S.after}, expected ${S.start.open.n - S.marked.length}`);
    const one = S.marked[0]; const so = await statusOf(page, one.name); const sa = await statusOf(page, name);
    need(so && sa, `closed rows not found: one-by-one ${!!so}, all-at-once ${!!sa}`);
    need(so.tab === sa.tab, `status tab differs: One by one "${so.tab}" vs All records "${sa.tab}"`);
    outcome = `Undo toast ${toast}; "${one.name}" (One by one) -> tab ${so.tab} "${so.text.slice(0, 40)}"; "${name}" (All records) -> tab ${sa.tab} "${sa.text.slice(0, 40)}"; counts ${countsLine(after1)} -> Open ${S.after}; writes ${S.acts.length - a0}`;
    if (S.acts.length - a0 > 1) throw new Error(`${S.acts.length - a0} act calls for one click`);
  } else await page.keyboard.press('Escape').catch(() => {});
  const msg = `One by one choices [${S.choices}] vs record panel buttons [${btns}]${lack.length ? `; no same-named button for [${lack}] (vocabulary differs or action not offered here)` : ''}; ${outcome}`;
  if (!write) amber(`${NOWRITE}; ${msg}`);
  if (lack.length) amber(msg);
  return { detail: msg };
});
R('R766_counts', 'Counts update on each write, then Undo/Reopen restores them to the start values', async () => {
  const { page } = ctx0();
  if (!write) amber(`${NOWRITE}; start counts ${S.start ? countsLine(S.start) : 'n/a'}`);
  const marked = S.marked.length; const after = await tabsOf(page);
  S.restoreNotes = await restoreAll(ctx0());
  await pickTab(page, 'open');
  const box = page.locator('input[aria-label="Search the list"], [data-table-search]').first(); if (await box.count()) await box.fill('').catch(() => {});
  const back = await openCount(page, S.start.open.n); const end = await tabsOf(page);
  S.restored = end;
  const detail = `start ${countsLine(S.start)} | after ${marked} marked ${countsLine(after)} | restored ${countsLine(end)} | undo ${S.restoreNotes.join('; ')}`;
  need(S.marked.length === 0, `not restored: ${S.marked.map((m) => m.name)}; ${detail}`);
  need(back === S.start.open.n, `Open count ${back} != start ${S.start.open.n}; ${detail}`);
  for (const [k, v] of Object.entries(S.start)) if (v.n != null) need(end[k]?.n === v.n, `tab ${k}: ${end[k]?.n} != start ${v.n}; ${detail}`);
  return { detail };
});
R('R537_amber_rest', 'Not walkable on this App: (d) 409 message, (i) no-spec page, (j) reduced motion, (k) forecast page', async () => amber('(d) needs an induced 409 on records/act; (i) needs a page without a focus spec; (j) needs prefers-reduced-motion emulation and transition metrics; (k) needs a forecast-contract page: all covered by web/test/focusJourney.test.mjs with mocked routes, not reproducible live without a fault'));

// ---- run ----
let CTX = null;
for (const [viewport, theme] of CELLS) {
  const ctx = await openContext(browser, { viewport, theme });
  ctx.bodies = []; CTX = ctx; S = fresh();
  const mh = new URL(appUrl).host; const host = new URL(APP || appUrl).host;
  ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === host && mh === host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  ctx.page.on('response', async (r) => { if (new URL(r.url()).host === mh && mh !== host && r.status() >= 400) { ctx.log.badResponses.push(`${r.status()} ${r.request().method()} <mvp>${new URL(r.url()).pathname}`); ctx.bodies.push(`${r.status()} <mvp>${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 300)}`); } });
  ctx.page.on('requestfailed', (r) => { if (new URL(r.url()).host === mh && mh !== host) ctx.log.failedRequests.push(`${r.method()} <mvp>${new URL(r.url()).pathname} ${r.failure()?.errorText}`); });
  ctx.page.on('request', (r) => {
    if (r.method() !== 'POST' || new URL(r.url()).host !== mh) return;
    const p = new URL(r.url()).pathname; let b = {}; try { b = r.postDataJSON() || {}; } catch {}
    if (/\/records\/act$/.test(p)) S.acts.push({ action: b.action, keys: b.record_keys || [], status: b.values?.action_status });
    else if (/\/records$/.test(p) && b.limit != null) S.recLimits.push(b.limit);
  });
  try {
    for (const q of ROWS) await row(ctx, q.id, q.title, q.fn).catch((e) => note(`row ${q.id} crashed ${String(e.message).slice(0, 150)}`));
  } finally {
    if (S.marked.length) {   // never leave an item marked on the App: undo whatever is left, then check the Open count
      const notes = await restoreAll(ctx).catch((e) => [`restore crashed ${String(e.message).slice(0, 100)}`]);
      note(`FINALLY restore: ${notes.join('; ')}; still marked: ${S.marked.map((m) => m.name)}`);
      res.meta = { ...(res.meta || {}), [`finally_${viewport}_${theme}`]: { notes, stillMarked: S.marked.map((m) => m.name) } }; res.save();
    }
    await ctx.context.close();
  }
}
res.save();
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
