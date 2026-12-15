// C72-INFOGRAPHIC-NOT-IN-DOCLIST (REQ-574) + REQ-620 / D-C83-3: make one use case's infographic, then the use case's row of Overview > Documents lists it by name (both screens);
// the Results bulk bar "Generate docs for N" opens the wizard, record what it offers. Usage: --session <finished run id> [--uc <tracking id fragment>].
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const out = a.out;
if (!a.session) throw new Error('--session required');
const res = results(out, { walk: 'walkinfodoc', session: a.session });
const meta = { session: a.session, uc: null, made: [], listed: [], offered: {} };
const browser = await launch();
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const dlg = (page) => page.locator('[role=dialog]');
const visible = async (loc, ms = 30000) => { await loc.first().waitFor({ state: 'visible', timeout: ms }); };
const save = () => { res.meta = meta; res.save(); };

async function row(ctx, id, title, fn) {
  const { page, log, viewport } = ctx;
  const m = mark(log); const r = { id: `${id}_${viewport}`, title, viewport };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 400); }
  await settle(page, 1000);
  r.shot = `shots/${id}_${viewport}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  r.url = page.url().replace(APP, '');
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  res.rows.push(r); save();
  note(`${r.rag} ${r.id} err=${r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  return r;
}

async function toResults(page) {
  await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await visible(page.getByRole('checkbox', { name: /^Select / }), 60000);
}
async function openDocuments(page) {
  await toResults(page);
  await page.getByRole('tab', { name: /^Overview/ }).first().click(); await settle(page, 2000);
  await page.locator('[data-overview-panel=documents]').click(); await settle(page, 3000);
  await visible(page.locator('[data-overview-documents]'));
}
const listed = (page, id) => page.locator(`[data-doc-use-case="${id}"] [data-doc-file]`).evaluateAll((l) => l.map((x) => x.dataset.docFile));

async function ucRow(page) {
  const rowEl = page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: new RegExp(`^Select (?!all)(?=.*${a.uc || '.'})`, 'i') }) }).filter({ has: page.getByRole('button', { name: /^(Re-generate|Generate) docs$/ }) }).last();
  return rowEl;
}

const c1 = await openContext(browser, { viewport: 'desktop', theme: 'light' });
const p1 = c1.page;
// 1. make the infographic of one use case
await row(c1, 'INFODOC_make', 'Generate the infographic of one use case, wait for Saved', async () => {
  await toResults(p1);
  const label = await p1.getByRole('checkbox', { name: new RegExp(`^Select (?!all)(?=.*${a.uc || '.'})`, 'i') }).first().getAttribute('aria-label');
  meta.uc = label;
  await (await ucRow(p1)).getByRole('button', { name: /^(Re-generate|Generate) docs$/ }).first().click();
  await visible(dlg(p1));
  for (const k of ['infographic', 'pptx', 'pdf', 'xlsx', 'docx']) {
    const b = p1.locator(`[data-doc-kind=${k}]`); if (!(await b.count())) continue;
    if ((await b.getAttribute('aria-checked') === 'true') !== (k === 'infographic')) await b.click();
  }
  meta.offered.single = await p1.locator('[data-doc-kind]').evaluateAll((l) => l.map((x) => `${x.dataset.docKind}:${x.getAttribute('aria-checked')}`));
  let fin = null;
  for (let k = 0; k < 14 && !fin; k++) {
    const f = dlg(p1).getByRole('button', { name: /Generate \d+ files?/ });
    if (await f.count()) fin = f.first(); else { await dlg(p1).getByRole('button', { name: /^Next/ }).first().click(); await p1.waitForTimeout(1500); }
  }
  if (!fin) throw new Error('never reached the final Generate button');
  await fin.click(); await p1.waitForTimeout(3000);
  for (let k = 0; k < 60; k++) { if (/(\d+) files? ready/.test(await p1.locator('body').innerText())) break; await p1.waitForTimeout(5000); }
  const states = await p1.locator('[data-doc-file-state]').evaluateAll((l) => l.map((x) => `${x.dataset.docFile}=${x.dataset.docFileState}`));
  meta.made = states;
  const bad = states.filter((s) => !s.endsWith('=done'));
  return { states, rag: states.length && !bad.length ? 'PASS' : 'FAIL', error: states.length && !bad.length ? undefined : `not Saved: ${states.join(', ') || 'no file state shown'}` };
});
const gt = dlg(p1).getByRole('button', { name: 'Go to Documents' });
if (await gt.count()) await gt.click(); else await dlg(p1).getByRole('button', { name: 'Close' }).first().click().catch(() => {});
await settle(p1, 2000);

async function listRow(ctx) {
  await row(ctx, 'INFODOC_list', 'Overview > Documents: the use case row lists the infographic by name', async () => {
    await openDocuments(ctx.page);
    const id = (/[A-Z0-9]+-?[A-Z]*\d+[A-Z0-9-]*/.exec((meta.uc || '').replace(/^Select\s*/i, '')) || [''])[0];
    const rows = await ctx.page.locator('[data-doc-use-case]').evaluateAll((l) => l.map((x) => ({ id: x.dataset.docUseCase, files: [...x.querySelectorAll('[data-doc-file]')].map((f) => f.dataset.docFile) })));
    meta.listed = rows;
    await ctx.page.locator('[data-doc-use-case] [data-doc-file]').first().scrollIntoViewIfNeeded().catch(() => {});
    meta.served = [...new Set(await ctx.page.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name.replace(/^.*\//, '')).filter((n) => /^index-.*\.(js|css)$/.test(n))))];
    const hit = rows.filter((r) => r.files.some((f) => /infograph/i.test(f)));
    return { rows, rag: hit.length ? 'PASS' : 'FAIL', error: hit.length ? undefined : 'no use case row of Documents lists an infographic file by name', infographicFiles: hit.flatMap((r) => r.files.filter((f) => /infograph/i.test(f))) };
  });
}
await listRow(c1);
// 2. bulk bar: what "Generate docs for N" offers (REQ-620, D-C83-3); nothing is generated
await row(c1, 'INFODOC_bulk', 'Results bulk bar: Generate docs for N selected, record what it offers', async () => {
  await toResults(p1);
  const boxes = p1.getByRole('checkbox', { name: /^Select (?!all)/i });
  if ((await boxes.count()) < 2) return { rag: 'BLOCKED', error: 'fewer than two use cases to select' };
  await boxes.nth(0).click(); await boxes.nth(1).click(); await settle(p1, 1000);
  const bar = p1.getByRole('button', { name: /^(Re-generate|Generate) docs for \d+/ });
  await visible(bar);
  meta.bulkButton = await bar.first().innerText();
  await bar.first().click(); await visible(dlg(p1));
  const read = async (scope) => { const s = p1.locator(`[data-doc-scope=${scope}]`); if (await s.count()) await s.click(); await settle(p1, 500); return p1.locator('[data-doc-kind]').evaluateAll((l) => l.map((x) => x.dataset.docKind)); };
  meta.offered.bulkOverall = await read('one'); meta.offered.bulkEach = await read('each');
  meta.bulkScopes = await p1.locator('[data-doc-scope]').evaluateAll((l) => l.map((x) => `${x.dataset.docScope}:${x.innerText.trim()}`));
  await p1.screenshot({ path: `${out}/shots/INFODOC_bulk_each_desktop.png` });
  await dlg(p1).getByRole('button', { name: /Close|Cancel/ }).first().click().catch(() => p1.keyboard.press('Escape'));
  return {};
});
await c1.context.close();
// 3. laptop screen, read only
const c2 = await openContext(browser, { viewport: 'laptop', theme: 'light' });
await listRow(c2);
await c2.context.close();
writeFileSync(`${out}/meta.json`, JSON.stringify(meta, null, 1));
save(); await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
