// WS-CUJ-C topic vibe: C47-CUJ-C13 (add or change features), C14 (versions and roll back), C15 (keep-previous vibe).
// Only our own MVP (--mvp <exact use case name>, the 2nd MVP of cuj_c_setup.md). Phases:
//   --phase vibe      one desktop/light cell: Home > Build > MVP > Add or change features > asks > previous choice > Rebuild (C13/C15 submit). --ask, --ask2, --previous keep|remove
//   --phase check     read-only matrix (6 cells): history lines, checklist per ask, versions drawer, App links readable (C13/C14/C15 verify)
//   --phase rollback  one cell: Versions of the App > Roll back to --to N > confirm; wait for the new version (C14)
// Every row: one shot, its own console/page/4xx-5xx slice, one RAG. Nothing is filtered out.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const phase = a.phase || 'check';
const mvp = a.mvp || '';
const res = results(out, { walk: `cujc_vibe-${phase}`, phase, mvp });
const browser = await launch();
const CELLS = phase === 'check' ? Object.keys(VIEWPORTS).flatMap((v) => THEMES.map((t) => [v, t])) : [['desktop', 'light']];
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const meta = { mvp, historyUrl: '' };
const saveMeta = () => { res.meta = meta; res.save(); };
const visible = async (loc, ms = 20000) => { await loc.first().waitFor({ state: 'visible', timeout: ms }); };

async function row(ctx, id, title, fn, opts = {}) {
  const { page, log, viewport, theme } = ctx;
  const m = mark(log);
  const b0 = ctx.bodies.length;
  const r = { id, title, viewport, theme };
  const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, opts.settle ?? 1000);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}`, fullPage: false }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  r.seconds = Math.round((Date.now() - t0) / 1000);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.error || dirty) r.cause = r.cause || (r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row');
  res.rows.push(r); saveMeta();
  note(`${r.rag} ${id} ${viewport}/${theme} err=${r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  return r;
}

// History rows of the MVP, read with the page's own history request (URL captured from the Build page itself).
async function history(page) {
  if (!meta.historyUrl) return null;
  return page.evaluate(async (u) => { const r = await fetch(u); return r.ok ? r.json() : { error: r.status }; }, meta.historyUrl);
}
const latestRow = (h) => [...(h?.latest || [])].filter((r) => JSON.stringify(r).includes(mvp)).sort((x, y) => (y.spec_version || 0) - (x.spec_version || 0))[0] || null;

async function toMvp(ctx) {
  const { page } = ctx;
  page.on('response', (r) => { const u = r.url(); if (/\/implement\/history\?/.test(u) && r.ok()) meta.historyUrl = u.replace(APP, ''); });
  await row(ctx, 'V01_build', `Home > Build > ${mvp}`, async () => {
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    await page.getByRole('tab', { name: 'Build' }).or(page.getByRole('link', { name: 'Build', exact: true })).or(page.getByRole('button', { name: 'Build', exact: true })).first().click();
    await settle(page, 4000);
    const item = page.locator('nav[aria-label="Use cases"] button', { hasText: mvp }).first();
    if (!(await item.count())) {
      for (const b of await page.locator('[data-build-run]').all()) { await b.click(); await settle(page, 3000); if (await item.count()) break; }
    }
    await item.click(); await settle(page, 4000);
    await visible(page.getByRole('button', { name: /^Add or change features/ }));
    meta.versionBefore = latestRow(await history(page))?.spec_version ?? null;
    return { versionBefore: meta.versionBefore };
  });
}

async function waitVersion(page, want) {
  let got = null;
  for (let k = 0; k < 40; k++) { await page.waitForTimeout(6000); got = latestRow(await history(page))?.spec_version; if (got >= want) break; }
  if (!(got >= want)) throw new Error(`no version ${want} (latest ${got})`);
  return got;
}

async function phaseVibe(ctx) {
  const { page } = ctx;
  await toMvp(ctx);
  await row(ctx, 'V02_dialog', 'Add or change features dialog opens', async () => {
    await page.getByRole('button', { name: /^Add or change features/ }).click();
    await visible(page.locator('[data-vibe-features-dialog]'));
  });
  const addVibe = (id, title, ask) => row(ctx, id, title, async () => {
    await page.locator('[data-vibe-box=mvp] textarea').fill(ask);
    await page.getByRole('button', { name: 'Add vibe', exact: true }).click(); await settle(page, 800);
    const waiting = await page.locator('[data-waiting]').allInnerTexts();
    if (!waiting.some((w) => w.includes(ask.slice(0, 20)))) throw new Error('ask not in Changes waiting');
    return { waiting, limitNotes: await page.locator('[data-vibe-limit]').allInnerTexts() };
  });
  if (a.ask) await addVibe('V03_add_column', 'Add vibe: add a column', a.ask);
  if (a.ask2) await addVibe('V04_remove_page', 'Add vibe: remove a page', a.ask2);
  await row(ctx, 'V05_previous', `Keep or remove the previous version: pick ${a.previous || 'default'}`, async () => {
    const group = page.locator('[data-vibe-previous]');
    await visible(group);
    const labels = await group.locator('label').allInnerTexts();
    if (a.previous) await group.locator(`input[value=${a.previous}]`).check();
    return { choices: labels, picked: await group.locator('input:checked').getAttribute('value') };
  });
  await row(ctx, 'V06_failure_email', 'Rule 7: failure email carried into the rebuild is empty', async () => {
    const emails = latestRow(await history(page))?.spec_json?.schedule?.failure_emails;
    return { failureEmails: emails ?? null, rag: Array.isArray(emails) && emails.length === 0 ? 'PASS' : 'AMBER', detail: 'the vibe dialog has no failure-email field; the value is carried from the latest spec' };
  });
  await row(ctx, 'V07_rebuild', 'Rebuild submits the next version', async () => {
    const btn = page.locator('[data-rebuild]');
    const label = await btn.innerText();
    await btn.click();
    meta.submittedVersion = await waitVersion(page, (meta.versionBefore || 0) + 1);
    return { buttonLabel: label, submittedVersion: meta.submittedVersion };
  }, { settle: 3000 });
}

async function phaseCheck(ctx) {
  const { page } = ctx;
  await toMvp(ctx);
  await row(ctx, 'K01_history', 'History: Live and Side App lines, checklist per ask', async () => {
    if (!(await page.getByRole('button', { name: /History/ }).count())) { await page.getByRole('button', { name: /Add or change features/ }).first().click(); await settle(page, 2500); } await page.getByRole('button', { name: /History/ }).first().click(); await settle(page, 1500);
    const live = await page.locator('[data-app-live]').allInnerTexts();
    const side = await page.locator('[data-app-side]').allInnerTexts();
    const versions = await page.locator('[data-history-version]').evaluateAll((l) => l.map((e) => e.innerText.slice(0, 300)));
    const requirements = await page.locator('[data-requirement]').evaluateAll((l) => l.map((e) => `${e.getAttribute('data-requirement')}: ${e.innerText.slice(0, 160)}`));
    const heads = await page.locator('[data-checklist-headline]').allInnerTexts();
    if (!meta.dump) { meta.dump = true; writeFileSync(`${out}/history_latest.json`, JSON.stringify((await history(page))?.latest, null, 1).slice(0, 60000)); }
    return { live, side, versions, requirements, heads, rag: versions.length ? 'PASS' : 'FAIL' };
  });
  await row(ctx, 'K02_versions', 'Versions of the App tile: live version marked, earlier versions rollable', async () => {
    await page.getByRole('button', { name: /^Versions of the App/ }).first().click();
    await visible(page.locator('section[aria-label=Versions]'));
    const items = await page.locator('section[aria-label=Versions] li[data-version]').evaluateAll((l) => l.map((e) => `${e.getAttribute('data-version')}${e.hasAttribute('data-live-version') ? ' LIVE' : ''}${e.hasAttribute('data-side-version') ? ' SIDE' : ''} | ${e.innerText.replace(/\s+/g, ' ').slice(0, 160)}`));
    const rollbacks = await page.getByRole('button', { name: /^Roll back to version/ }).count();
    return { items, rollbacks, rag: items.some((i) => i.includes('LIVE')) ? 'PASS' : 'AMBER' };
  });
  await row(ctx, 'K03_app_links', 'Every App link on the page is readable (2xx) with the walk token', async () => {
    await page.keyboard.press('Escape').catch(() => {});
    const links = await page.locator('a[href*="databricksapps.com"]').evaluateAll((l) => [...new Set(l.map((e) => e.href).filter(Boolean))]);
    const checked = [];
    for (const u of links) { const r = await page.context().request.get(u, { maxRedirects: 3 }).catch((e) => ({ status: () => `ERR ${e.message.slice(0, 60)}` })); checked.push(`${u} -> ${r.status()}`); }
    return { links: checked, rag: links.length && checked.every((c) => / -> 2\d\d$/.test(c)) ? 'PASS' : 'AMBER' };
  });
}

async function phaseRollback(ctx) {
  const { page } = ctx;
  await toMvp(ctx);
  const to = String(a.to || '');
  const group = page.getByRole('group', { name: `Confirm the roll back to version ${to}` });
  await row(ctx, 'R01_ask', `Roll back the App to version ${to}: confirm text`, async () => {
    await page.getByRole('button', { name: /^Versions of the App/ }).first().click();
    await visible(page.locator('section[aria-label=Versions]'));
    await page.getByRole('button', { name: `Roll back to version ${to}`, exact: true }).click();
    await visible(group);
    return { confirm: await group.innerText() };
  });
  await row(ctx, 'R02_confirm', 'Roll back confirmed, next version submitted', async () => {
    await group.getByRole('button', { name: 'Roll back', exact: true }).click();
    return { submittedVersion: await waitVersion(page, (meta.versionBefore || 0) + 1) };
  }, { settle: 3000 });
}

for (const [viewport, theme] of CELLS) {
  const ctx = await openContext(browser, { viewport, theme });
  ctx.bodies = [];
  ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 500)}`); });
  try { await ({ vibe: phaseVibe, check: phaseCheck, rollback: phaseRollback })[phase](ctx); } catch (e) { note(`cell ${viewport}/${theme} crashed ${e.message.slice(0, 200)}`); }
  await ctx.context.close();
}
saveMeta();
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
