// WS-CUJ-C lifecycle walk. Phases: --phase marketplace --session <id> (C20, read-only, Cancel at end)
//   | uninstall --session <id> --uc "<c47c_ name>" (C17, own use case only) | bulk --session <id> --ucs "<a>|<b>" (C18, own only).
import { writeFileSync } from 'node:fs';
import { args, APP, launch, openContext, mark, since, settle, results, VIEWPORTS } from './walklib.mjs';
const a = args();
const out = a.out || process.env.WALK_OUT || '.';
const phase = a.phase || 'marketplace';
const session = a.session || '';
const ours = String(a.uc || a.ucs || '').split('|').map((s) => s.trim()).filter(Boolean);
const res = results(out, { walk: `cujc-lifecycle-${phase}`, phase, session });
const note = (m) => console.log(`[lifecycle] ${m}`);
const CELLS = a.matrix === '0' ? [['desktop', 'light']] : [['desktop', 'light'], ['desktop', 'dark'], ['laptop', 'light'], ['laptop', 'dark'], ['phone', 'light'], ['phone', 'dark']];
const browser = await launch();

async function row(ctx, id, title, fn) {
  const { page, log, viewport, theme } = ctx; const m = mark(log); const b0 = ctx.bodies.length;
  const r = { id, title, viewport, theme };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, 1000);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  res.rows.push(r); res.save(); note(`${r.rag} ${id} ${viewport}/${theme} ${r.error || ''} ${r.detail || ''}`);
  return r;
}
const visible = (loc, ms = 20000) => loc.first().waitFor({ state: 'visible', timeout: ms });
const click = async (loc) => { await loc.first().click(); await settle(loc.page(), 1500); };

// Home > Get Started > the run's Review page. The product link is used when it is on screen; the hash route is the logged fallback.
async function toReview(ctx) {
  const { page } = ctx;
  await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await click(page.getByRole('button', { name: 'Get Started' }));
  const link = page.locator(`a[href*="${session}"], [data-session-id="${session}"], :text("${session}")`).first();
  if (await link.isVisible().catch(() => false)) { await click(link); return 'product link'; }
  await page.goto(`${APP}/#/review/${encodeURIComponent(session)}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  return 'FALLBACK hash route (no run link found from Get Started)';
}
const dump = async (ctx, name) => writeFileSync(`${out}/${name}.txt`, await ctx.page.evaluate(() => [...document.querySelectorAll('button, a, [role=tab], input')].filter((e) => e.offsetParent).map((e) => `${e.tagName}|${(e.getAttribute('aria-label') || e.innerText || e.value || '').trim().slice(0, 70)}`).join('\n')));

async function marketplace(ctx) {
  const { page } = ctx; let via = ''; const mk = [];
  page.on('response', async (r) => { if (r.url().includes('/value/marketplace')) mk.push(`${r.status()} ${(await r.text().catch(() => '')).slice(0, 600)}`); });
  await row(ctx, 'C20_01_review', 'Home > Get Started > run Review', async () => { via = await toReview(ctx); await dump(ctx, 'review_controls'); return { detail: via, rag: via.startsWith('FALLBACK') ? 'AMBER' : 'PASS' }; });
  await row(ctx, 'C20_02_dialog', 'Open Calculate value on a use case', async () => {
    await click(page.getByRole('button', { name: /Calculate value|Edit value|^Edit$/ }));
    const re = page.getByRole('button', { name: 'Recalculate' }); if (await re.first().isVisible().catch(() => false)) await click(re); // already-valued card: Edit opens a small box first
    await visible(page.locator('#calculate-value-title, [aria-label="Steps"]'));
  });
  await row(ctx, 'C20_03_market', 'Reach the Market and public data step (macro page)', async () => {
    const macro = page.locator('[data-wizard-page^="macro:"]'); const log = [];
    for (let i = 0; i < 14 && !(await macro.first().isVisible().catch(() => false)); i++) {
      log.push((await page.locator('ol[aria-label="Steps"]').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 160));
      const next = page.getByRole('button', { name: 'Next' });
      if (await next.isEnabled().catch(() => false)) await click(next); else await page.waitForTimeout(8000); // the plan is still computing
    }
    writeFileSync(`${out}/steps_${ctx.viewport}_${ctx.theme}.txt`, [...new Set(log)].join('\n'));
    await visible(macro, 5000);
  });
  await row(ctx, 'C20_04_series', 'Pick a source lists Marketplace listings (REQ-594d)', async () => {
    const pick = page.locator('[data-macro-source="marketplace"], button:has-text("Marketplace")');
    for (let i = 0; i < 4 && !(await page.locator('[data-marketplace-listings]').first().isVisible().catch(() => false)); i++) {
      if (await page.locator('[data-wizard-page="macro:series"]').count()) break;
      const n = page.getByRole('button', { name: /Next|Pick|Use public data|Yes/ }); if (!(await n.first().isVisible().catch(() => false))) break; await click(n);
    }
    if (await pick.first().isVisible().catch(() => false)) await click(pick);
    const n = await page.locator('[data-marketplace-listing]').count();
    return { detail: `listings=${n}`, rag: n ? 'PASS' : 'AMBER' };
  });
  await row(ctx, 'C20_05_request', 'Not-installed listing offers Request Access (REQ-774)', async () => {
    const li = page.locator('[data-marketplace-listing]'); const ra = page.getByRole('link', { name: 'Request Access' });
    const inst = await page.locator('[data-marketplace-listing]:has-text("Installed as")').count();
    const n = await ra.count();
    // Read-only: never click Request Access (it opens a Marketplace page and marks waiting); only assert it is a link with an href.
    const href = n ? await ra.first().getAttribute('href') : null;
    writeFileSync(`${out}/marketplace_route_${ctx.viewport}_${ctx.theme}.txt`, mk.join('\n'));
    return { detail: `route_calls=${mk.length} first=${(mk[0] || '').slice(0, 120)} listings=${await li.count()} installed=${inst} request_access=${n} href=${href ? 'yes' : 'no'}`, rag: n && href ? 'PASS' : (await li.count()) ? 'AMBER' : 'AMBER' };
  });
  await row(ctx, 'C20_06_cancel', 'Close the dialog without saving', async () => { await page.keyboard.press('Escape'); await settle(page, 1500); await page.locator('#calculate-value-title').waitFor({ state: 'hidden', timeout: 10000 }); });
}

async function openBuilt(ctx) {
  await toReview(ctx);
  await dump(ctx, `review_controls_${ctx.viewport}`);
}

async function uninstall(ctx) {
  const { page } = ctx; const name = ours[0];
  if (!name || !name.startsWith('c47c_') && a.allow_unprefixed !== '1') throw new Error('refusing: --uc must be a c47c_ own use case from cuj_c_setup.md');
  await row(ctx, 'C17_01_review', 'Home > Get Started > Review', async () => ({ detail: await openBuilt(ctx) }));
  await row(ctx, 'C17_02_build', 'Open the own use case on the Build page', async () => { await click(page.getByText(name, { exact: false })); await click(page.getByRole('button', { name: /Open MVP|Build|Rebuild/ })); });
  await row(ctx, 'C17_03_confirm', 'Uninstall this use case opens the confirm; shared-App warning shown when shared (REQ-460)', async () => {
    await click(page.getByRole('button', { name: /Uninstall this use case/ })); await visible(page.getByText(/Uninstall everything/));
    const shared = await page.locator('[data-uninstall-shared]').count(); const text = await page.locator('[data-uninstall-shared]').allInnerTexts();
    return { detail: `shared_block=${shared} ${text.join(' ').slice(0, 300)}` };
  });
  await row(ctx, 'C17_04_run', 'Confirm: uninstall version queued then Uninstalled', async () => {
    await click(page.getByRole('button', { name: new RegExp(`Uninstall ${name}`) })); await visible(page.locator('[data-uninstalled], [data-uninstalled-version]'), 600000);
  });
}

async function bulk(ctx) {
  const { page } = ctx;
  if (ours.length < 2 || ours.some((n) => !n.startsWith('c47c_'))) throw new Error('refusing: --ucs needs 2+ c47c_ own names');
  await row(ctx, 'C18_01_review', 'Home > Get Started > Review', async () => ({ detail: await toReview(ctx) }));
  await row(ctx, 'C18_02_select', 'Tick only our use cases; bar shows Uninstall N Apps', async () => {
    for (const n of ours) await page.getByLabel(`Select ${n}`, { exact: false }).first().check();
    await visible(page.getByRole('button', { name: new RegExp(`^Uninstall ${ours.length} Apps`) }));
  });
  await row(ctx, 'C18_03_dialog', 'Dialog lists only our use cases (REQ-802)', async () => {
    await click(page.getByRole('button', { name: new RegExp(`^Uninstall ${ours.length} Apps`) })); await visible(page.locator('[data-uninstall-many]'));
    await page.locator('[data-uninstall-rows] li').first().waitFor({ timeout: 30000 });
    const names = await page.locator('[data-uninstall-row]').allInnerTexts();
    const foreign = names.filter((t) => !ours.some((n) => t.includes(n)));
    return { detail: `rows=${names.length} foreign=${foreign.length} shared_block=${await page.locator('[data-uninstall-shared]').count()}`, rag: foreign.length ? 'FAIL' : 'PASS', foreign };
  });
  await row(ctx, 'C18_04_confirm', 'Confirm: every row Uninstall queued (only when dialog was all ours)', async () => {
    if (res.rows.at(-1)?.foreign?.length) throw new Error('foreign rows in dialog: not confirming');
    await click(page.getByRole('button', { name: new RegExp(`^Uninstall ${ours.length} Apps`) }).last());
    await page.waitForFunction((k) => document.querySelectorAll('[data-uninstall-row][data-state=done]').length >= k, ours.length, { timeout: 300000 });
  });
}

for (const [viewport, theme] of CELLS) {
  const ctx = await openContext(browser, { viewport, theme }); ctx.viewport = viewport; ctx.theme = theme; ctx.bodies = [];
  ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 400)}`); });
  try { await ({ marketplace, uninstall, bulk })[phase](ctx); } catch (e) { note(`cell ${viewport}/${theme} stopped: ${e.message.slice(0, 200)}`); }
  await ctx.context.close();
  if (phase !== 'marketplace') break; // destructive phases run once, in the first cell
}
res.save(); await browser.close();
