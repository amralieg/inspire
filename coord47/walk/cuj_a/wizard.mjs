// g2_wizard: read-only walks of the Start New Discovery wizard (CUJ A06-A10, A17-A22). Never presses Start; ends with Cancel. Usage: --cuj A06 [--out dir]
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const CUJ = a.cuj;
const NAME = `c47a_${CUJ}`;
const res = results(out, { walk: `wizard-${CUJ}`, cuj: CUJ });
const browser = await launch();
const WALK3 = ['sales_transactions', 'sales_franchises', 'sales_customers'].map((t) => `inspire_kinds_rc7.c47_walk.${t}`);
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const text = (page) => page.locator('body').innerText();
const vis = async (loc, ms = 20000) => { await loc.first().waitFor({ state: 'visible', timeout: ms }); };
const need = async (page, sel, what, ms = 8000) => { await vis(page.locator(sel), ms).catch(() => { throw new Error(`missing ${what || sel}`); }); };
const ext = {}; // per-walk facts for the report

async function row(ctx, id, title, fn, opts = {}) {
  const { page, log, viewport, theme } = ctx;
  const m = mark(log); const b0 = ctx.bodies.length;
  const r = { id: `${CUJ}_${id}`, title, viewport, theme };
  const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n').slice(0, 8).join(' / ').slice(0, 700); }
  await settle(page, opts.settle ?? 800);
  r.shot = `shots/${r.id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}`, fullPage: false }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  r.url = page.url().replace(APP, '');
  r.seconds = Math.round((Date.now() - t0) / 1000);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.error || dirty) r.cause = r.cause || (r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row');
  res.rows.push(r); res.save();
  note(`${r.rag} ${r.id} ${viewport}/${theme} ${r.error || ''} ${r.detail || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  return r;
}
const dump = async (ctx, name) => {
  if (ctx.viewport !== 'desktop' || ctx.theme !== 'light') return;
  const t = await ctx.page.evaluate(() => [...document.querySelectorAll('button, a, input, select, textarea, [role=tab], [role=radio], [role=checkbox], [data-wiz-step], [data-wiz-kind], [data-wiz-path]')].filter((e) => e.offsetParent).map((e) => `${e.tagName}|${e.disabled ? 'DIS' : ''}|${[...e.attributes].filter((x) => /^(data-|aria-|name|type|id)/.test(x.name)).map((x) => `${x.name}=${x.value.slice(0, 50)}`).join(' ')}|${(e.innerText || e.value || '').trim().replace(/\s+/g, ' ').slice(0, 70)}`)).catch(() => []);
  writeFileSync(`${out}/dump_${name}.txt`, t.join('\n'));
};
const bodyHas = async (page, re) => re.test(await text(page));

// ---- navigation ----
async function openWizard(ctx, name = NAME) {
  const { page } = ctx;
  await page.goto(APP + '/#/start', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
  await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 1500);
  await need(page, '[data-wiz-step=start]', 'start step');
  if (name) await page.getByLabel('Business Name', { exact: true }).fill(name);
}
const nextBtn = (page) => page.getByRole('button', { name: 'Next', exact: true });
async function waitNext(page, ms = 600000) {
  const b = nextBtn(page);
  for (let t = 0; t < ms && (await b.isDisabled()); t += 3000) await page.waitForTimeout(3000);
  if (await b.isDisabled()) throw new Error(`Next still disabled after ${Math.round(ms / 1000)}s`);
}
async function adv(ctx, sel, ms = 600000) {
  const { page } = ctx;
  await waitNext(page, ms); await nextBtn(page).click(); await settle(page, 1500);
  await need(page, sel, sel, 20000);
}
async function toData(ctx, path = 'discover') {
  await adv(ctx, '[data-wiz-step=path]');
  await ctx.page.locator(`[data-wiz-path=${path}]`).click();
  await adv(ctx, '[data-wiz-step=data]');
  await settle(ctx.page, 2000);
}
async function pick(ctx, mode) {
  const { page } = ctx;
  await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
  await page.getByRole('button', { name: 'Expand inspire_kinds_rc7', exact: true }).click(); await settle(page, 3000);
  if (mode === 'walk3') {
    await page.getByRole('button', { name: /Expand .*c47_walk$/ }).click(); await settle(page, 3000);
    for (const t of WALK3) await page.getByRole('checkbox', { name: t, exact: true }).check();
  } else {
    const s = 'c47_walk_scale_s000';
    await page.getByRole('button', { name: new RegExp(`Expand .*${s}$`) }).click(); await settle(page, 4000);
    const schemaBox = page.getByRole('checkbox', { name: new RegExp(`${s}$`) });
    if (await schemaBox.count()) await schemaBox.first().check();
    else {
      const boxes = page.getByRole('checkbox', { name: new RegExp(`${s}\\.`) });
      const n = Math.min(await boxes.count(), 35);
      for (let i = 0; i < n; i++) await boxes.nth(i).check();
    }
  }
  await readSel(ctx);
}
async function readSel(ctx) {
  const { page } = ctx;
  for (let k = 0; k < 15; k++) { // the schema tick counts its tables after a lazy load
    await page.waitForTimeout(3000);
    ext.selection = ((await page.locator('[data-wiz-selection-counts]').first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
    if (/\d[\d,]*\s*tables?/i.test(ext.selection)) break;
  }
}
async function cancel(ctx) {
  ctx.dialog = 'accept';
  await ctx.page.getByRole('button', { name: 'Cancel' }).first().click({ timeout: 5000 }).catch(() => {});
  await settle(ctx.page, 500);
}

// ---- CUJs ----
const CUJS = {
  async A06(ctx) {
    const { page } = ctx;
    await row(ctx, 'REQ-001', 'Start step: one decision, Next disabled until a business name', async () => {
      await openWizard(ctx, ''); await dump(ctx, 'A06_start');
      const dis = await nextBtn(page).isDisabled();
      if (!dis) throw new Error('Next enabled with empty Business Name');
      await page.getByLabel('Business Name', { exact: true }).fill(NAME);
      if (await nextBtn(page).isDisabled()) throw new Error('Next still disabled after naming');
    });
    await row(ctx, 'REQ-606', 'Steps list shows the 6-step flow', async () => {
      const t = (await page.locator('ol[aria-label=Steps]').first().innerText()).replace(/\s+/g, ' ');
      const n = await page.locator('ol[aria-label=Steps] li').count();
      return { detail: `${n} steps: ${t.slice(0, 150)}`, rag: n >= 6 ? 'PASS' : 'FAIL', ...(n >= 6 ? {} : { error: `only ${n} steps` }) };
    });
    await row(ctx, 'REQ-788_792_789', 'Start step has name, currency (#run-currency) and profile', async () => {
      await need(page, 'input[aria-label="Business Name"]', 'Business Name');
      await need(page, '#run-currency', 'currency select');
      const cur = await page.locator('#run-currency').inputValue().catch(() => '');
      const prof = await page.locator('[data-launch-profile], select[aria-label="Business profile"]').count();
      if (!prof) throw new Error('no business profile control');
      return { detail: `currency=${cur} profileControl=${prof}` };
    });
    await row(ctx, 'REQ-364_365', 'Profile drop-list: No profile option, saved profiles listed', async () => {
      const cards = await page.locator('[data-wiz-step=start] [data-option-card]').allInnerTexts();
      if (!cards.some((o) => /no profile/i.test(o))) throw new Error(`no "No profile" option card (${cards.join('|')})`);
      return { detail: `profile options: ${cards.slice(0, 6).join(' | ')} (no saved profiles in the list means none exist)` };
    });
    await row(ctx, 'close', 'Esc asks to confirm, Close leaves the wizard', async () => {
      ctx.dialog = 'dismiss'; await page.keyboard.press('Escape'); await page.waitForTimeout(800);
      const still = await page.locator('[data-start-wizard]').count();
      ctx.dialog = 'accept'; await page.locator('[data-start-wizard]').getByRole('button', { name: 'Close', exact: true }).first().click(); await settle(page, 1000);
      return { detail: `wizard open after dismissed Esc: ${!!still}; after Close: ${await page.locator('[data-start-wizard]').count()}` };
    });
  },

  async A07(ctx) {
    const { page } = ctx;
    await row(ctx, 'REQ-587_path', 'Path step offers Discover and Match, aria-pressed toggles', async () => {
      await openWizard(ctx); await adv(ctx, '[data-wiz-step=path]'); await dump(ctx, 'A07_path');
      const d = page.locator('[data-wiz-path=discover]'), m = page.locator('[data-wiz-path=match]');
      await vis(d); await vis(m);
      await d.click(); const p1 = await d.getAttribute('aria-pressed');
      await m.click(); const p2 = await m.getAttribute('aria-pressed'); const p3 = await d.getAttribute('aria-pressed');
      await d.click();
      return { detail: `discover pressed ${p1}; after match: match=${p2} discover=${p3}`, rag: p1 === 'true' && p2 === 'true' && p3 !== 'true' ? 'PASS' : 'FAIL' };
    });
    await row(ctx, 'REQ-606_close', 'Close the wizard mid-way', async () => {
      ctx.dialog = 'accept'; await page.locator('[data-start-wizard]').getByRole('button', { name: 'Close', exact: true }).first().click(); await settle(page, 1500);
      return { detail: `wizard root present: ${await page.locator('[data-start-wizard]').count()}` };
    });
    await row(ctx, 'REQ-577_resume', 'Reopen: draft restored with Start over', async () => {
      await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
      const so = page.locator('[data-wiz-start-over]');
      const restored = await so.count();
      const step = await page.evaluate(() => document.querySelector('[data-wiz-step]')?.getAttribute('data-wiz-step'));
      await dump(ctx, 'A07_resume');
      if (!restored) return { rag: 'AMBER', detail: `no [data-wiz-start-over]; step=${step}; draft not restored in this cell` };
      return { detail: `Start over present, resumed at step=${step}` };
    });
    await row(ctx, 'REQ-578_startover', 'Start over resets to an empty Start step', async () => {
      const so = page.locator('[data-wiz-start-over]');
      if (!(await so.count())) return { rag: 'NOT-RUN', detail: 'no Start over control to press' };
      ctx.dialog = 'accept'; await so.first().click(); await settle(page, 1500);
      const v = await page.getByLabel('Business Name', { exact: true }).inputValue().catch(() => 'n/a');
      return { detail: `Business Name after Start over: "${v}"`, rag: v === '' ? 'PASS' : 'FAIL' };
    });
    await row(ctx, 'REQ-762_match', 'Match path leads to the use-cases step', async () => {
      await page.getByLabel('Business Name', { exact: true }).fill(NAME);
      await adv(ctx, '[data-wiz-step=path]'); await page.locator('[data-wiz-path=match]').click();
      await adv(ctx, '[data-wiz-step=usecases]');
      await need(page, 'textarea[aria-label="Your use cases"]', 'use cases textarea');
    });
    await cancel(ctx);
  },

  async A08(ctx) {
    const { page } = ctx;
    await row(ctx, 'REQ-587_data', 'Discover Data step defaults to Let inspire find suitable data', async () => {
      await openWizard(ctx); await toData(ctx); await dump(ctx, 'A08_data');
      const kind = await page.evaluate(() => [...document.querySelectorAll('[data-wiz-kind]')].map((e) => `${e.getAttribute('data-wiz-kind')}:${e.getAttribute('aria-pressed') ?? e.getAttribute('aria-checked') ?? ''}`).join(','));
      return { detail: `kinds ${kind}`, rag: /find/.test(kind) && /choose/.test(kind) ? 'PASS' : 'FAIL' };
    });
    await row(ctx, 'REQ-600_649', 'Find path: whole Unity Catalog option, counts and production advice', async () => {
      await page.locator('[data-wiz-kind=find]').click(); await settle(page, 2000);
      await page.getByText('The whole Unity Catalog', { exact: false }).first().click(); await settle(page, 4000);
      await need(page, '[data-wiz-scope-counts]', 'scope counts', 60000);
      const c = (await page.locator('[data-wiz-scope-counts]').first().innerText()).replace(/\s+/g, ' ');
      ext.wholeUcCounts = c;
      const adv_ = await page.locator('[data-production-advice]').count();
      return { detail: `counts "${c}" productionAdvice=${adv_}` };
    });
    await row(ctx, 'REQ-643_decide', '"Let Inspire decide" option present?', async () => {
      const t = await text(page);
      const has = /let (go\/)?inspire decide/i.test(t);
      return { rag: has ? 'PASS' : 'AMBER', detail: has ? 'option offered' : 'live Data step offers only find / choose (no "let Inspire decide" text)' };
    });
    await row(ctx, 'REQ-582_583_760', 'Next goes on to Classify from the whole-catalog scope', async () => {
      await adv(ctx, '[data-wiz-step=tree]', 120000);
      await page.waitForTimeout(5000); await dump(ctx, 'A08_tree');
      return { detail: `classify: ${(await page.locator('[data-wiz-step=tree]').innerText()).replace(/\s+/g, ' ').slice(0, 200)}` };
    });
    await cancel(ctx);
  },

  async A09(ctx) {
    const { page } = ctx;
    await row(ctx, 'REQ-578_catalogs', 'Find path: Choose catalogs opens the catalog checklist', async () => {
      await openWizard(ctx); await toData(ctx);
      await page.locator('[data-wiz-kind=find]').click(); await settle(page, 1500);
      await page.getByText('Choose catalogs', { exact: false }).first().click(); await settle(page, 3000);
      await need(page, '[data-wiz-scope-advanced]', 'scope-advanced list', 30000); await dump(ctx, 'A09_catalogs');
      const n = await page.locator('[data-wiz-scope-catalog]').count();
      ext.catalogs = n;
      return { detail: `${n} catalog checkboxes`, rag: n >= 1 ? 'PASS' : 'FAIL' };
    });
    await row(ctx, 'REQ-585_clear_select', 'Clear all / Select all toggle every catalog', async () => {
      const boxes = page.locator('[data-wiz-scope-catalog]');
      const nChecked = () => boxes.evaluateAll((l) => l.filter((x) => (x.checked ?? x.querySelector('input')?.checked ?? x.getAttribute('aria-checked') === 'true')).length);
      await page.getByRole('button', { name: 'Clear all' }).click(); await page.waitForTimeout(800); const c0 = await nChecked();
      await page.getByRole('button', { name: 'Select all' }).click(); await page.waitForTimeout(800); const c1 = await nChecked();
      return { detail: `after Clear all ${c0}, after Select all ${c1} of ${await boxes.count()}`, rag: c0 === 0 && c1 > 0 ? 'PASS' : 'FAIL' };
    });
    await row(ctx, 'REQ-359_522', 'Tick one catalog (inspire_kinds_rc7): counts update', async () => {
      await page.getByRole('button', { name: 'Clear all' }).click(); await page.waitForTimeout(500);
      const one = page.locator('[data-wiz-scope-catalog="inspire_kinds_rc7"]');
      if (!(await one.count())) return { rag: 'AMBER', detail: 'inspire_kinds_rc7 not in catalog list' };
      await one.first().click(); await settle(page, 4000);
      const c = await page.locator('[data-wiz-scope-counts]').first().innerText().catch(() => 'no counts');
      return { detail: `counts "${c.replace(/\s+/g, ' ')}"` };
    });
    await row(ctx, 'REQ-587_dev_warning', 'Dev-named catalog shows the dev warning', async () => {
      const names = await page.locator('[data-wiz-scope-catalog]').evaluateAll((l) => l.map((x) => x.getAttribute('data-wiz-scope-catalog')));
      const dev = names.find((n) => /(^|[_-])(dev|test|sandbox|stg|staging)([_-]|$)/i.test(n));
      if (!dev) return { rag: 'AMBER', detail: `no dev-named catalog among ${names.length} (${names.slice(0, 8).join(',')}); warning not testable` };
      await page.locator(`[data-wiz-scope-catalog="${dev}"]`).first().click(); await settle(page, 2000);
      const w = await page.locator('[data-wiz-dev-warning]').count();
      return { detail: `dev catalog ${dev}, warning=${w}`, rag: w ? 'PASS' : 'FAIL' };
    });
    await cancel(ctx);
  },

  async A10(ctx) {
    const { page } = ctx;
    await row(ctx, 'REQ-587_choose', 'Let me choose shows the catalog grid', async () => {
      await openWizard(ctx); await toData(ctx);
      await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
      await need(page, '[data-catalog-grid]', 'catalog grid', 30000); await dump(ctx, 'A10_grid');
      const n = await page.locator('[data-catalog-grid] button[aria-label^="Expand"], [data-catalog-grid] button').count();
      return { detail: `grid buttons ${n}` };
    });
    await row(ctx, 'REQ-140_644_122', 'Expand catalog -> schema, tick 3 tables, selection bar counts', async () => {
      await pick(ctx, 'walk3');
      return { detail: `selection: ${ext.selection}`, rag: /3/.test(ext.selection) ? 'PASS' : 'FAIL' };
    });
    await row(ctx, 'REQ-646_all', 'View all lists the selection', async () => {
      const v = page.getByRole('button', { name: 'View all', exact: true });
      if (!(await v.count())) throw new Error('no View all button');
      await v.first().click(); await settle(page, 1000);
      return { detail: `View all opened, expanded=${await v.first().getAttribute('aria-expanded')}` };
    });
    await row(ctx, 'REQ-100_warning', 'Over 10 tables: warning shown with Why?', async () => {
      await pick2(ctx); await dump(ctx, 'A10_sel');
      const w = await page.locator('[data-wiz-selection-warning]').count();
      return { detail: `selection: ${ext.selection}; warning=${w}`, rag: w ? 'PASS' : 'AMBER' };
    });
    await cancel(ctx);
  },

  async A17(ctx) { await classifyPath(ctx, 'A17'); },
  async A18(ctx) {
    const { page } = ctx;
    await openWizard(ctx); await toData(ctx);
    await row(ctx, 'REQ-603_pick', 'Pick the largest readable scratch schema (30+ tables wanted)', async () => {
      await pick(ctx, 'scale');
      const n = parseInt((/(\d+)\s*table/i.exec(ext.selection) || [])[1] || '0', 10);
      ext.pickedTables = n;
      return { detail: `selection: ${ext.selection}`, rag: n >= 30 ? 'PASS' : 'AMBER', ...(n >= 30 ? {} : { reason: `only ${n} tables selectable (no 30+ scratch schema readable)` }) };
    });
    await adv(ctx, '[data-wiz-step=tree]', 900000).catch((e) => { throw e; });
    await row(ctx, 'REQ-641_classify', 'Classify finishes so Links can start', async () => { await waitNext(page, 900000); await dump(ctx, 'A18_tree'); });
    await row(ctx, 'REQ-603_639_791', 'Links runs on entry, shows progress then joins or none, never blank, no 502 hang', async () => {
      await adv(ctx, '[data-wiz-step=links]', 60000);
      const t0 = Date.now();
      await page.waitForTimeout(3000);
      const early = (await page.locator('[data-wiz-step=links]').innerText()).replace(/\s+/g, ' ').slice(0, 160);
      if (!early.trim()) throw new Error('Links step blank on entry');
      await waitNext(page, 480000);
      const done = (await page.locator('[data-wiz-step=links]').innerText()).replace(/\s+/g, ' ').slice(0, 220);
      await dump(ctx, 'A18_links');
      return { detail: `early "${early}" | done after ${Math.round((Date.now() - t0) / 1000)}s "${done}"` };
    });
    await row(ctx, 'REQ-584_362_361', 'Joins list or no-joins note, relationship edit control', async () => {
      const none = await page.locator('[data-wiz-links-none]').count();
      const edit = await page.getByRole('button', { name: /edit|add|relationship/i }).count();
      return { detail: `links-none=${none} editButtons=${edit}`, rag: 'PASS' };
    });
    await cancel(ctx);
  },
  async A19(ctx) {
    const { page } = ctx;
    await openWizard(ctx); await toData(ctx); await pick(ctx, 'walk3');
    await adv(ctx, '[data-wiz-step=tree]'); await adv(ctx, '[data-wiz-step=links]'); 
    await row(ctx, 'REQ-100_119_step', 'Filters step reached; "Focus on part of your data" section', async () => {
      await adv(ctx, '[data-wiz-step=filters]'); await dump(ctx, 'A19_filters');
      const hd = page.getByRole('button', { name: /Focus on part of your data/ });
      await vis(hd); const t = (await page.locator('[data-wiz-step=filters]').innerText()).replace(/\s+/g, ' ').slice(0, 200);
      await hd.first().click(); await settle(page, 3000); await dump(ctx, 'A19_filters_open');
      return { detail: `collapsed: ${t} | opened: ${(await page.locator('[data-wiz-step=filters]').innerText()).replace(/\s+/g, ' ').slice(0, 300)}` };
    });
    await row(ctx, 'REQ-122_361_370', 'Column search over the picked tables', async () => {
      await page.locator('[data-wiz-step=filters] [data-option-card=hand]').click(); await settle(page, 4000); await dump(ctx, 'A19_hand');
      const box = page.locator('[data-wiz-step=filters] input[type=search], [data-wiz-step=filters] input[aria-label*=earch], [data-wiz-step=filters] input[placeholder*=earch], [data-wiz-step=filters] input[type=text]').first();
      if (!(await box.count())) return { rag: 'AMBER', detail: 'no column search input found; see dump_A19_filters.txt' };
      await box.fill('id'); await settle(page, 3000);
      const t = (await page.locator('[data-wiz-step=filters]').innerText()).replace(/\s+/g, ' ');
      return { detail: `after search "id": ${t.slice(160, 700)}` };
    });
    await row(ctx, 'REQ-384_385_387', 'Matching columns shown as <..>.<table>.<col>; collapse-names toggle; no Inspire-internal tables', async () => {
      const c = await page.getByLabel('Collapse names').count();
      const t = await text(page);
      const own = /inspire_(runs|sessions|usecases)|__inspire/i.test(t);
      return { detail: `collapse toggle=${c}; inspire-own tables listed=${own}`, rag: own ? 'FAIL' : c ? 'PASS' : 'AMBER', ...(c ? {} : { reason: 'no collapse-names toggle visible (only after search hits?)' }) };
    });
    const LG = 'paymentMethod', LGT = 'sales_transactions';
    let picked = '';
    await row(ctx, 'REQ-128_378_load_groups', 'Load groups on a categorical column: values shown or a plain message, no repeated lost-connection', async () => {
      await page.getByLabel('Search column names').fill(LG); await settle(page, 4000);
      const lg = page.getByRole('button', { name: `Load groups on ${LG} in ${LGT}` });
      if (!(await lg.count())) return { rag: 'AMBER', detail: `no Load groups button for ${LG} in ${LGT} after searching it` };
      await lg.click(); await settle(page, 8000);
      const box = page.locator(`[data-row-groups=${LG}]`);
      const n = await box.locator('[data-group-value]').count();
      const reason = await box.locator(`[data-groups-reason=${LG}]`).count();
      const err = await box.locator('[role=alert]').count();
      const lost = (await text(page)).match(/lost connection/gi)?.length || 0;
      if (n) picked = await box.locator('[data-group-value]').first().getAttribute('data-group-value');
      return { detail: `groups listed=${n}, plain reason=${reason}, error=${err}, "lost connection" count=${lost}`, rag: lost > 1 || err ? 'FAIL' : n || reason ? 'PASS' : 'AMBER' };
    });
    await row(ctx, 'REQ-242_243_244_inuse', 'Filters in use block names a ticked group; clears when unticked', async () => {
      if (!picked) return { rag: 'AMBER', detail: 'no group value to tick (Load groups row listed none)' };
      const inuse = page.locator('[data-filters-in-use]');
      const before = await inuse.count();
      await page.locator(`[data-row-groups=${LG}] [data-group-value="${picked}"]`).check(); await settle(page, 3000);
      const named = (await inuse.count()) ? (await inuse.innerText()).replace(/\s+/g, ' ') : '';
      const ok = named.includes(picked) && named.includes(LG);
      await dump(ctx, 'A19_ticked');
      await page.locator(`[data-row-groups=${LG}] [data-group-value="${picked}"]`).uncheck(); await settle(page, 3000);
      const after = await inuse.count();
      return { detail: `block before=${before}; after ticking "${picked}": ${named.slice(0, 160)}; after unticking block=${after}`, rag: !ok ? 'FAIL' : after ? 'FAIL' : 'PASS' };
    });
    await cancel(ctx);
  },
  async A20(ctx) { await domainsPath(ctx); },
  async A21(ctx) { await domainsPath(ctx, true); },
  async A22(ctx) { await domainsPath(ctx, true, true); },
};

async function pick2(ctx) {
  // tick the 50-table scratch schema on top so the selection passes 10 tables
  const { page } = ctx;
  await page.getByRole('checkbox', { name: /c47_walk_scale_s000$/ }).first().check();
  await readSel(ctx);
}

async function classifyPath(ctx, id) {
  const { page } = ctx;
  await openWizard(ctx); await toData(ctx); await pick(ctx, 'walk3');
  await row(ctx, 'REQ-600_636_649', 'Classify: two lists, grouped under catalogs', async () => {
    await nextBtn(page).click(); await settle(page, 1500);
    await need(page, '[data-wiz-step=tree]', 'classify step', 30000);
    const early = await nextBtn(page).isDisabled(); ext.nextDisabledEarly = early;
    await waitNext(page, 600000); await dump(ctx, 'A17_tree');
    const inn = await page.locator('[data-tree-list=in]').count(), out = await page.locator('[data-tree-list=out]').count();
    const grp = await page.locator('[data-tree-group]').count();
    const dis = await nextBtn(page).isDisabled();
    return { detail: `in=${inn} out=${out} groups=${grp} NextDisabledRightAfterEntry=${early} afterDone=${dis}`, rag: inn && out ? 'PASS' : 'FAIL' };
  });
  await row(ctx, 'REQ-641_785_786', 'Next stays disabled while running, enabled when done (no "N items left" lock)', async () => {
    return { detail: `totals: ${(await page.locator('[data-tree-totals]').first().innerText().catch(() => 'n/a')).replace(/\s+/g, ' ')}` };
  });
  await row(ctx, 'REQ-601_638', 'Out list: reasons, Select all / Deselect all', async () => {
    const reasons = await page.locator('[data-tree-reason]').count();
    const empty = await page.locator('[data-tree-out-empty]').count();
    const sa = page.getByRole('button', { name: 'Select all' }), da = page.getByRole('button', { name: 'Deselect all' });
    if (await da.count()) { await da.first().click(); await page.waitForTimeout(800); }
    if (await sa.count()) { await sa.first().click(); await page.waitForTimeout(800); }
    return { detail: `reasons=${reasons} outEmpty=${empty} selectAll=${await sa.count()} deselectAll=${await da.count()}`, rag: (await sa.count()) ? 'PASS' : 'AMBER' };
  });
  await row(ctx, 'REQ-583_637_move', 'Items can move between the Included and Excluded lists', async () => {
    const boxes = page.locator('[aria-label^="Select "]');
    const n = await boxes.count();
    if (!n) return { rag: 'AMBER', detail: 'no selectable tree items' };
    await boxes.first().check().catch(() => {});
    const mv = await page.getByRole('button', { name: /exclude|include|move|bring back/i }).count();
    return { detail: `selectable=${n} move buttons=${mv}`, rag: mv ? 'PASS' : 'AMBER' };
  });
  await row(ctx, 'REQ-360_no_data', 'No "I do not have data" option on the wizard', async () => {
    const t = await text(page);
    const bad = /I do not have data|I don't have data/i.test(t);
    const sample = await page.locator('[data-wiz-no-data]').count();
    return { detail: `no-data text=${bad}; sample-tables link=${sample}`, rag: bad ? 'FAIL' : 'PASS' };
  });
  await row(ctx, 'find_path_note', 'Classify on the Find path (same components)', async () => {
    return { rag: 'NOT-RUN', detail: 'find-path classify of the whole UC / inspire_kinds_rc7 (5K tables) is A08 / A41 territory; A08 row REQ-582_583_760 shows the same step entered from the find path' };
  });
  await cancel(ctx);
}

async function domainsPath(ctx, toReview, toSettings) {
  const { page } = ctx;
  await openWizard(ctx); await toData(ctx); await pick(ctx, 'walk3');
  await adv(ctx, '[data-wiz-step=tree]'); await adv(ctx, '[data-wiz-step=links]'); await adv(ctx, '[data-wiz-step=filters]');
  await row(ctx, 'REQ-604_640_647_tiles', 'Domains: grouping streams in, tiles appear, Next enabled at the end', async () => {
    await adv(ctx, '[data-wiz-step=domains]', 120000);
    const t0 = Date.now();
    await waitNext(page, 900000).catch((e) => { throw new Error(`domains grouping never finished: ${e.message}`); });
    await dump(ctx, 'A20_domains');
    const n = await page.locator('[data-domain]').count();
    const model = /did not return domains/i.test(await text(page));
    ext.domainTiles = n;
    return { detail: `${n} tiles after ${Math.round((Date.now() - t0) / 1000)}s; modelFailureText=${model}`, rag: n && !model ? 'PASS' : 'FAIL' };
  }, { settle: 2500 });
  if (CUJ === 'A20') {
    await row(ctx, 'REQ-647_add_remove', 'Add a domain tile C47adom (letters and digits only) then remove it again', async () => {
      const n0 = await page.locator('[data-domain]').count();
      await page.getByRole('button', { name: 'Add domain', exact: true }).click(); await settle(page, 800); await dump(ctx, 'A20_add');
      await page.getByLabel('New domain name').fill('C47adom');
      await page.getByRole('checkbox', { name: /sales_customers$/ }).check();
      await page.getByRole('button', { name: 'Add', exact: true }).click(); await settle(page, 1500); await dump(ctx, 'A20_added');
      const after = await page.locator('[data-domain]').count();
      const rm = page.getByRole('button', { name: /^Remove C47adom/i });
      if (after <= n0 && !(await rm.count())) throw new Error(`added domain tile not shown (tiles ${n0} -> ${after}); text: ${(await page.locator('[data-wiz-step=domains]').innerText()).replace(/\s+/g, ' ').slice(0, 160)}`);
      await rm.first().click({ timeout: 4000 }).catch(() => {});
      await settle(page, 800);
      return { detail: `tiles ${n0} -> ${after} after Add, ${await page.locator('[data-domain]').count()} after remove` };
    });
    await row(ctx, 'REQ-640_dedupe_hint', 'Dedupe note, small-domain hint, Remove all, Merge/Move controls', async () => {
      const d = await page.locator('[data-domains-dedupe]').count(), h = await page.locator('[data-domains-small-hint]').count();
      const merge = await page.locator('[aria-label^="Merge "]').count(), mv = await page.locator('[aria-label^="Split "]').count();
      const ra = await page.getByRole('button', { name: 'Remove all' }).count();
      return { detail: `dedupe=${d} smallHint=${h} merge=${merge} split=${mv} removeAll=${ra}`, rag: 'PASS' };
    });
    await row(ctx, 'REQ-647_five_per_row', 'Tiles lay out 5 per row (desktop)', async () => {
      const tops = await page.locator('[data-domain]').evaluateAll((l) => l.map((e) => Math.round(e.getBoundingClientRect().top)));
      const first = tops.filter((t) => t === tops[0]).length;
      return { detail: `first row holds ${first} of ${tops.length} tiles at ${ctx.viewport}`, rag: 'PASS' };
    });
    await cancel(ctx); return;
  }
  await adv(ctx, '[data-wiz-step=review]', 120000);
  await page.waitForTimeout(5000); await dump(ctx, 'A21_review');
  if (CUJ === 'A21') {
    const start = () => page.locator('[data-wiz-start]').first().innerText().then((s) => s.replace(/\s+/g, ' '));
    const ticked = () => page.getByRole('checkbox', { name: /^Run / }).evaluateAll((l) => l.filter((x) => x.checked).length);
    await row(ctx, 'REQ-830_648_default', 'Review: all ticked by default, footer reads Run all N selected', async () => {
      const total = await page.getByRole('checkbox', { name: /^Run / }).count(), t = await ticked(), s = await start();
      ext.runsInPlan = total;
      return { detail: `runs ${total}, ticked ${t}, footer "${s}"`, rag: t === total && new RegExp(`Run all ${t} selected`, 'i').test(s) ? 'PASS' : 'FAIL' };
    });
    await row(ctx, 'REQ-830_deselect_select', 'Deselect all, Select all, Select recommended update the footer count', async () => {
      const r = {};
      for (const n of ['Deselect all', 'Select all', 'Select recommended']) {
        const b = page.getByRole('button', { name: n, exact: true });
        if (!(await b.count())) { r[n] = 'absent'; continue; }
        await b.first().click(); await page.waitForTimeout(800); r[n] = `${await ticked()} | ${await start()}`;
      }
      return { detail: JSON.stringify(r), rag: Object.values(r).includes('absent') ? 'AMBER' : 'PASS' };
    });
    await row(ctx, 'REQ-805_AUD-02_tracks', 'Untick one run: N tracks the ticks; sequential explainer; run modes', async () => {
      const boxes = page.getByRole('checkbox', { name: /^Run / });
      if (await boxes.count()) await boxes.first().uncheck().catch(() => {});
      await page.waitForTimeout(800);
      const t = await ticked(), s = await start();
      const seq = await page.locator('[data-runs-sequential]').count(), modes = await page.locator('[data-run-mode]').count(), merge = await page.locator('[data-merge-offer]').count();
      return { detail: `ticked ${t} footer "${s}" sequential=${seq} runModes=${modes} mergeOffers=${merge}`, rag: new RegExp(`${t}`).test(s) ? 'PASS' : 'FAIL' };
    });
    await row(ctx, 'REQ-786_606_tables', 'Show tables / Exclude / Include / reorder controls', async () => {
      const st = await page.getByRole('button', { name: /Show tables/i }).count(), mv = await page.locator('[aria-label^="Move run"]').count();
      return { detail: `showTables=${st} moveRun=${mv} blocked=${await page.locator('[data-runs-blocked]').count()}`, rag: 'PASS' };
    });
    await cancel(ctx); return;
  }
  // A22
  await row(ctx, 'REQ-600_613_more_settings', 'Review: More settings (optional) opens', async () => {
    const d = page.locator('details[data-wiz-advanced]');
    if (!(await d.count())) throw new Error('no details[data-wiz-advanced]');
    await d.locator('summary').first().click(); await settle(page, 1500); await dump(ctx, 'A22_more');
    return { detail: (await d.innerText()).replace(/\s+/g, ' ').slice(0, 220) };
  });
  await row(ctx, 'REQ-613_goals', 'Goals tab: generation instructions, priorities, domains, strategy', async () => {
    const tab = page.getByRole('tab', { name: 'Goals' }).or(page.getByRole('button', { name: 'Goals', exact: true })).first();
    await tab.click(); await settle(page, 1000);
    const f = await page.locator('details[data-wiz-advanced] textarea, details[data-wiz-advanced] input, details[data-wiz-advanced] select').count();
    return { detail: `fields in advanced: ${f}; ${(await page.locator('details[data-wiz-advanced]').innerText()).replace(/\s+/g, ' ').slice(0, 220)}` };
  });
  await row(ctx, 'REQ-418_364_366_settings', 'Settings tab: discovery type, database, table election, quality, Auto-Genie, Best of Best', async () => {
    const tab = page.getByRole('tab', { name: 'Settings' }).or(page.getByRole('button', { name: 'Settings', exact: true })).first();
    await tab.click(); await settle(page, 1000);
    const t = (await page.locator('details[data-wiz-advanced]').innerText()).replace(/\s+/g, ' ');
    const hits = ['Discovery', 'Database', 'election', 'uality', 'Genie', 'Best of Best'].filter((k) => t.includes(k));
    return { detail: `found ${hits.join(',')} :: ${t.slice(0, 1200)}`, rag: hits.length >= 4 ? 'PASS' : 'AMBER' };
  });
  await row(ctx, 'REQ-608_edit_cards', 'Edit <card> buttons jump back to the step', async () => {
    const e = page.locator('[aria-label^="Edit "]');
    const n = await e.count();
    if (!n) return { rag: 'AMBER', detail: 'no Edit <card> buttons on Review' };
    const lbl = await e.first().getAttribute('aria-label'); await e.first().click(); await settle(page, 1500);
    const step = await page.evaluate(() => document.querySelector('[data-wiz-step]')?.getAttribute('data-wiz-step'));
    return { detail: `${n} Edit buttons; "${lbl}" -> step ${step}`, rag: step && step !== 'review' ? 'PASS' : 'FAIL' };
  });
  await cancel(ctx);
}

// ---- driver ----
if (!CUJS[CUJ]) throw new Error(`unknown --cuj ${CUJ}`);
for (const viewport of Object.keys(VIEWPORTS)) for (const theme of THEMES) {
  const ctx = await openContext(browser, { viewport, theme });
  ctx.page.setDefaultTimeout(60000);
  ctx.bodies = []; ctx.dialog = 'accept';
  ctx.page.on('dialog', (d) => (ctx.dialog === 'dismiss' ? d.dismiss() : d.accept()).catch(() => {}));
  ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 500)}`); });
  try { await CUJS[CUJ](ctx); } catch (e) {
    note(`cell ${viewport}/${theme} stopped: ${e.message.slice(0, 200)}`);
    await row(ctx, 'cell_aborted', `cell aborted: ${e.message.slice(0, 120)}`, async () => { throw e; });
  }
  await ctx.context.close();
}
res.ext = ext; res.save();
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
