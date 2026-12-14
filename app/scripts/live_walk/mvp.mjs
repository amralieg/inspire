// Build MVP part of the journey (REQ-E2E-01): open Review, click Build MVP on one use case, step the wizard, start it, then watch the row until it reads Open MVP (or Building).
// Usage: --session <id> --vp desktop|laptop [--uc <title>] [--wait-min N]. Own file; journey.mjs untouched.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const session = a.session;
if (!session) throw new Error('--session required');
const res = results(out, { walk: 'journey-mvp', session });
const meta = { session };
const browser = await launch();
const ctx = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const { page, log, viewport, theme } = ctx;
const dlg = page.locator('[role=dialog]');
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
async function row(id, title, fn) {
  const m = mark(log); const r = { id, title, viewport, theme }; const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, 1500);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  if (a['expect-refusal'] && id === 'B03_start') { r.expected = [...r.badResponses.filter((x) => /^403 /.test(x)), ...r.consoleErrors.filter((x) => /status of 403/.test(x))]; r.badResponses = r.badResponses.filter((x) => !/^403 /.test(x)); r.consoleErrors = r.consoleErrors.filter((x) => !/status of 403/.test(x)); }
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  r.seconds = Math.round((Date.now() - t0) / 1000);
  res.rows.push(r); res.meta = meta; res.save();
  note(`${r.rag} ${id} ${viewport} err=${r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  return r;
}
const rowOf = (title) => page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${title}`, exact: true }) }).filter({ has: page.getByRole('button', { name: /Build MVP|Open MVP|Building|Rebuild MVP/ }) }).last();
let uc = a.uc || '';
await row('B01_list_build_mvp', 'Review list shows a Build MVP button', async () => {
  await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ state: 'visible', timeout: 60000 });
  const btn = page.getByRole('button', { name: /^Build MVP/ });
  meta.buildButtons = await btn.count();
  if (!meta.buildButtons) throw new Error('no Build MVP button on the list');
  if (!uc) uc = await btn.first().evaluate((b) => { let e = b; while (e && !e.querySelector('input[type=checkbox][aria-label^="Select "]')) e = e.parentElement; return e.querySelector('input[type=checkbox][aria-label^="Select "]').getAttribute('aria-label').replace(/^Select /, ''); });
  meta.uc = uc;
});
await row('B02_wizard', `Build MVP wizard opens and steps through (${uc})`, async () => {
  await rowOf(uc).getByRole('button', { name: /^Build MVP/ }).first().click();
  await dlg.waitFor({ state: 'visible', timeout: 30000 });
  const start = dlg.getByRole('button', { name: /Start Use Case MVP/ });
  for (let k = 0; k < 14 && !(await start.count()); k++) {
    const n = dlg.getByRole('button', { name: /^Next/ });
    for (let w = 0; w < 60 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
    if (!(await n.count())) break;
    await n.first().click(); await page.waitForTimeout(2500);
  }
  if (!(await start.count())) throw new Error('never reached Start Use Case MVP');
  meta.wizardText = (await dlg.innerText()).replace(/\n+/g, ' / ').slice(0, 400);
});
await row('B03_start', 'Start Use Case MVP with Genie', async () => {
  await dlg.getByRole('button', { name: /Start Use Case MVP/ }).first().click();
  await page.waitForTimeout(5000);
  if (a['expect-refusal']) { // R02: the walk user cannot SELECT the use case's table: the page must say so in person-side words
    const t = await page.locator('body').innerText(); writeFileSync(`${out}/r02_text_${viewport}.txt`, t);
    const lines = t.split('\n').filter((x) => /can.t read|cannot read|read access|ask the owner|SELECT/i.test(x)).map((x) => x.trim().slice(0, 300));
    const person = /You can.t read \d+ source tables?/.test(t), appSide = /The App can.t read/.test(t);
    meta.refusalLines = lines;
    return { person, appSide, rag: person && !appSide ? 'PASS' : 'FAIL', error: person && !appSide ? undefined : `person=${person} appSide=${appSide}` };
  }
  meta.afterStart = (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 300);
});
await row('B04_open_mvp', 'MVP builds and the row offers Open MVP', async () => {
  await page.keyboard.press('Escape').catch(() => {});
  const t0 = Date.now(); const limit = (Number(a['wait-min']) || 25) * 60000; let label = '';
  while (Date.now() - t0 < limit) {
    await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
    label = await rowOf(uc).getByRole('button', { name: /Build MVP|Open MVP|Building|Rebuild MVP/ }).first().innerText().catch(() => '?');
    note(`mvp cell: ${label}`);
    if (/Open MVP|Rebuild MVP/.test(label)) break;
    await page.waitForTimeout(60000);
  }
  meta.mvpCell = label;
  if (!/Open MVP/.test(label)) return { rag: 'FAIL', cause: `MVP cell ended as "${label}"` };
  await rowOf(uc).getByRole('button', { name: /Open MVP/ }).first().click(); await settle(page, 4000);
  meta.openUrl = page.url().replace(APP, '');
});
if (a.r01) {
  const decide = async (p) => { const d = p.locator('[data-focus-decide]'); await d.first().waitFor({ state: 'visible', timeout: 90000 }); return d; };
  let gp = page;
  await row('R01_card', 'Generated App: record card shows a decision action', async () => {
    const pages = ctx.context.pages(); gp = pages[pages.length - 1]; await gp.waitForLoadState('domcontentloaded').catch(() => {}); await settle(gp, 4000);
    meta.genUrl = gp.url().replace(APP, '<app>');
    writeFileSync(`${out}/gen_text_${viewport}.txt`, await gp.locator('body').innerText());
    writeFileSync(`${out}/gen_controls_${viewport}.txt`, (await gp.evaluate(() => [...document.querySelectorAll('button, a, [role=tab]')].filter((e) => e.offsetParent).map((e) => `${e.tagName}|${(e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 60)}`).join('\n'))));
    const d = await decide(gp);
    meta.choices = await d.first().locator('button').evaluateAll((l) => l.map((b) => b.getAttribute('aria-label')));
    if (!meta.choices.length) throw new Error('decision group has no buttons');
  });
  await row('R01_decide', 'Clicking a decision records it and the UI shows it', async () => {
    const d = await decide(gp);
    const choice = d.first().getByRole('button', { name: /Mark done|Approve|Accept/ }).first();
    meta.clicked = await choice.getAttribute('aria-label'); const calls = []; gp.on('response', (r) => { if (r.request().method() !== 'GET') calls.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`); });
    await choice.click(); await gp.waitForTimeout(4000); meta.decisionCalls = calls;
    const saved = await gp.locator('svg[aria-label=Saved]').count(); const t = await gp.locator('body').innerText(); writeFileSync(`${out}/gen_after_${viewport}.txt`, t);
    meta.savedMark = saved;
    if (!saved && !/done|saved|recorded/i.test(t)) throw new Error('no sign that the decision was recorded');
  });
}
res.meta = meta; res.save();
await browser.close();
console.log(`MVP_UC=${uc}`);
