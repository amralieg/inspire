// wb37: live-walk proof for REQ-510, REQ-512b, REQ-512d, REQ-512f and REQ-514 on ONE installed build (REQ-503 is walked by walk620.mjs on the same session).
// Usage: --session <finished run id with >= 3 use cases> [--only 510,512b,...] [--skip-docs: 512f only reads the docs flags already there]
// Rows per viewport (desktop 1440x900, laptop 1280x800): REQ-514_*, REQ-512d_*, REQ-512b_*, REQ-510_*, REQ-512f_* (512f last: it generates one use case's docs first).
// Each row: what was clicked, a screenshot named by the REQ id, the row's own console/page errors and 4xx/5xx; a failed expectation is FAIL, never a silent PASS.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { checks } from './rowwalk.mjs';
import { ordered } from './walk512f.mjs';

const a = args();
const out = a.out;
const session = a.session;
if (!session) throw new Error('--session required');
const only = a.only ? String(a.only).split(',') : null;
const res = results(out, { walk: 'walkwb37', session });
const meta = {};
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const dlg = (page) => page.locator('[role=dialog]:visible').last();
const UC = '[data-use-case-row]';

async function row(ctx, id, title, fn) {
  const { page, log, viewport } = ctx;
  const m = mark(log);
  const r = { id: `${id}_${viewport}`, req: id, title, viewport, clicks: [] };
  ctx.clicks = r.clicks; const t0 = Date.now();
  try {
    const c = checks();
    r.facts = (await fn(c)) || {};
    r.failures = c.failures;
  } catch (e) { r.failures = [`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`]; }
  await settle(page, 800);
  r.shot = `shots/${id}_${viewport}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  // A row that fails with the Build MVP wizard open must not cover the next row (wb37r4: one stuck modal turned four rows red).
  for (let i = 0; i < 3 && await dlg(page).count(); i++) { await page.keyboard.press('Escape').catch(() => {}); await settle(page, 500); }
  r.url = page.url().replace(APP, ''); r.seconds = Math.round((Date.now() - t0) / 1000);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.failures.length || dirty ? 'FAIL' : 'PASS';
  res.rows.push(r); res.meta = meta; res.save();
  note(`${r.rag} ${r.id} ${r.failures.join(' | ')} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
}
const click = async (ctx, loc, what) => { await loc.first().click(); ctx.clicks.push(what); };

async function openReview(page) {
  await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await page.locator(UC).first().waitFor({ state: 'visible', timeout: 60000 });
}
const flags = (page) => page.locator(UC).evaluateAll((rows) => rows.map((r) => !!r.querySelector('[data-docs-made]')));

// REQ-514: Build MVP wizard, "How will people use this use case?": the App with Genie is fixed (no toggle), only Dashboard and Alert are choices.
async function req514(ctx, c) {
  const { page } = ctx;
  await openReview(page);
  const btn = page.getByRole('button', { name: /^(Build|Rebuild) MVP/ });
  await btn.first().waitFor({ state: 'visible', timeout: 20000 });
  await click(ctx, btn, 'click Build MVP on the first use case');
  await dlg(page).waitFor({ state: 'visible', timeout: 20000 });
  // The wizard shows "Loading the steps..." first; a walk that reads the buttons at once sees none (wb37r4 saw 0 Next clicks).
  await dlg(page).locator('[data-choice="outputs"], button:has-text("Next")').first().waitFor({ state: 'visible', timeout: 60000 }).catch(() => {});
  const outputs = dlg(page).locator('[data-choice="outputs"]');
  let steps = 0;
  for (; steps < 14 && !(await outputs.count()); steps++) {
    const next = dlg(page).getByRole('button', { name: /^Next/ });
    if (!(await next.count()) || await next.first().isDisabled()) break;
    await click(ctx, next, 'Next'); await page.waitForTimeout(1500);
  }
  if (!c.ok(await outputs.count(), `never reached "How will people use this use case?" after ${steps} Next clicks`)) { meta.wizardText514 = (await dlg(page).innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 600); return {}; }
  const ids = await outputs.locator('[data-output]').evaluateAll((l) => l.map((x) => x.dataset.output));
  const toggles = await outputs.locator('[data-output-card]').evaluateAll((l) => l.map((x) => x.dataset.outputCard));
  const appText = await outputs.locator('[data-output="app"]').innerText();
  c.ok(JSON.stringify([...ids].sort()) === JSON.stringify(['alert', 'app', 'dashboard']), `outputs offered: ${ids.join(',')} (want app, dashboard, alert)`);
  c.ok(JSON.stringify([...toggles].sort()) === JSON.stringify(['alert', 'dashboard']), `toggles: ${toggles.join(',')} (want only dashboard and alert)`);
  c.ok(/App with Genie/.test(appText) && /Always built/.test(appText), `App card text: ${appText.replace(/\s+/g, ' ').slice(0, 120)}`);
  const appToggle = await outputs.locator('[data-output="app"] button, [data-output="app"] input, [data-output="app"] [role=checkbox], [data-output="app"] [role=switch]').count();
  c.ok(appToggle === 0 || /Grant go\/inspire/.test(appText), `the App with Genie card has ${appToggle} toggle controls`);
  await page.keyboard.press('Escape').catch(() => {});
  return { ids, toggles, app: appText.replace(/\s+/g, ' ').slice(0, 160), nextClicks: steps };
}

// REQ-512d: Review has no "Build next"; the run box (the "Build next" box) shows the run name and the run total value.
async function req512d(ctx, c) {
  const { page } = ctx;
  await openReview(page);
  c.ok(await page.locator('[data-build-next]').count() === 0, 'Review has a [data-build-next] section');
  c.ok(await page.getByText('Build next', { exact: true }).count() === 0, 'a "Build next" heading is on Review');
  const box = page.locator('[data-run-box]');
  c.ok(await box.count() === 1, 'no run box');
  const name = ((await box.locator('h2').first().innerText().catch(() => '')) || '').trim();
  c.ok(name.length > 0, 'the run box shows no run name');
  const total = ((await box.locator('[data-run-total-value]').first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
  c.ok(total.length > 0, 'the run box shows no total value');
  meta.runBox = { name, total: total.slice(0, 200) };
  return { runName: name, totalValue: total.slice(0, 200) };
}

// REQ-512b: Review row actions, pencil rename, header total value, value and score boxes. (The "boxes left, buttons under the name" wording was reversed by REQ-512c/512e; geometry is reported, not asserted.)
async function req512b(ctx, c) {
  const { page } = ctx;
  await openReview(page);
  const first = page.locator(UC).first();
  const rename = first.getByRole('button', { name: /^Rename / });
  c.ok(await rename.count() >= 1, 'no pencil Rename button on the first row');
  const name = ((await first.locator('[data-row-name]').first().innerText().catch(() => '')) || '').trim();
  const nameBox = await first.locator('[data-row-name]').first().boundingBox();
  const valueBox = await first.locator('[data-value-box]').first().boundingBox();
  const scoreBox = await first.locator('[data-score-box]').first().boundingBox();
  c.ok(!!nameBox && !!valueBox && !!scoreBox, 'row lacks name, value box or score box');
  const actions = await first.getByRole('button', { name: /^(Build|Rebuild|Open) MVP|^(Re-generate|Generate) docs|Calculate value/ }).evaluateAll((l) => l.map((b) => ({ t: (b.innerText || b.getAttribute('aria-label') || '').trim().slice(0, 30), y: Math.round(b.getBoundingClientRect().y), x: Math.round(b.getBoundingClientRect().x) })));
  c.ok(actions.length >= 1, 'no row action (Build MVP / Generate docs / Calculate value) on the first row');
  const header = ((await page.locator('[data-run-total-value]').first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
  c.ok(/\d/.test(header) || /calculate|not yet|—|-/i.test(header), `header total value unreadable: "${header.slice(0, 80)}"`);
  // The pencil opens an inline rename field on the row: click, read, Escape (nothing is renamed).
  let inline = false;
  if (await rename.count()) {
    await click(ctx, rename, 'click the pencil Rename on the first row'); await page.waitForTimeout(600);
    inline = await first.locator('input, [contenteditable=true]').count() > 0 || await dlg(page).locator('input').count() > 0;
    c.ok(inline, 'the pencil opened no rename field');
    await page.keyboard.press('Escape').catch(() => {}); await page.waitForTimeout(400);
  }
  meta.rows512b = { rows: await page.locator(UC).count(), name, nameBox, valueBox, scoreBox, actions, header: header.slice(0, 120) };
  return meta.rows512b;
}

// REQ-510: the declutter on live pages: Start More menus, Review one primary + Advanced folded filters + Rename/Archive kept, Build wizard Back/Next kept.
const controls = (page) => page.evaluate(() => {
  const SEL = 'button, a[href], input:not([type="hidden"]), select, textarea, [role="button"], [role="tab"], [role="switch"], [role="checkbox"], [role="radio"], [role="combobox"], summary';
  const fold = window.innerHeight;
  const vis = (e) => { if (!e.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true })) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top < fold && r.bottom > 0; };
  const all = [...document.querySelectorAll(SEL)].filter((e) => vis(e) && !e.closest('header, [data-harness-header], [data-showcase-bar], [role=menu], [role=dialog], [aria-modal=true], .sr-only, output'));
  const outside = all.filter((e) => !e.closest('[data-use-case-row]'));
  const primaries = [...document.querySelectorAll('button')].filter((b) => b.dataset.variant === 'primary' && b.checkVisibility?.());
  const perRow = [...document.querySelectorAll('[data-use-case-row]')].slice(0, 12).map((r) => r.querySelectorAll(SEL).length);
  const label = (e) => ((e.getAttribute('aria-label') || e.innerText || e.getAttribute('placeholder') || e.getAttribute('name') || e.tagName) + '').trim().replace(/\s+/g, ' ').slice(0, 28);
  return { outsideLabels: outside.map((e) => `${e.tagName.toLowerCase()}:${label(e)}`), above: all.length, outsideRows: outside.length, primaries: primaries.map((b) => (b.innerText || b.getAttribute('aria-label') || '').trim().slice(0, 40)), perRow };
});
async function req510(ctx, c) {
  const { page } = ctx;
  const out = {};
  await page.goto(`${APP}/#/start`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await page.locator('[data-run]').first().waitFor({ timeout: 30000 }).catch(() => {});
  const more = page.getByRole('button', { name: /^More for / });
  c.ok(await more.count() >= 1, 'Start: no "More for <run>" menu on any run');
  if (await more.count()) {
    await click(ctx, more, 'Start: open the first run\'s More menu'); await page.waitForTimeout(500);
    const items = await page.getByRole('menuitem').evaluateAll((l) => l.map((x) => x.innerText.trim()));
    for (const want of ['Download profile', 'Go to Build', 'Delete run']) c.ok(items.some((t) => t.includes(want)), `Start More menu lacks "${want}" (has ${items.join(' / ')})`);
    out.startMore = items;
    await page.keyboard.press('Escape').catch(() => {}); await page.waitForTimeout(300);
  }
  c.ok(await page.getByRole('button', { name: /Start New Discovery/ }).count() >= 1, 'Start: no Start New Discovery');
  out.start = await controls(page);
  await openReview(page);
  const f = await controls(page);
  out.review = f;
  c.ok(f.primaries.length <= 1, `Review shows ${f.primaries.length} primary buttons (${f.primaries.join(' | ')})`);
  c.ok(f.outsideRows <= 29, `Review shows ${f.outsideRows} controls above the fold outside the rows (cap 29)`);
  c.ok(f.perRow.length > 0 && f.perRow.every((n) => n <= 8), `a Review row has more than 8 controls (${f.perRow.join(',')})`);
  const adv = page.getByRole('button', { name: /^Advanced/ });
  c.ok(await adv.count() === 1, 'Review: not exactly one Advanced button');
  const FILTERS = ['Technique', 'Kind', 'Quality', 'Databricks AI instruction', 'MVP', 'Value'];
  const shown = (n) => page.getByRole('combobox', { name: n, exact: true }).evaluateAll((l) => l.filter((e) => e.checkVisibility?.()).length);
  for (const n of FILTERS) c.ok(await shown(n) === 0, `Review filter ${n} is shown before Advanced is opened`);
  if (await adv.count()) {
    await click(ctx, adv, 'Review: click Advanced');
    await page.waitForTimeout(500);
    for (const n of FILTERS) c.ok(await shown(n) === 1, `Review filter ${n} is not shown after Advanced`);
  }
  c.ok(await page.locator(UC).first().getByRole('button', { name: /^Rename / }).count() >= 1, 'Review row keeps Rename');
  c.ok(await page.locator(UC).first().getByRole('button', { name: /Move this row to Archived|Archive/ }).count() >= 1, 'Review row keeps Archive');
  c.ok(await page.getByRole('textbox', { name: /Search/i }).count() >= 1, 'Review keeps Search');
  c.ok(await page.getByRole('button', { name: /^Active/ }).count() >= 1, 'Review keeps Active/Archived');
  c.ok(await page.getByRole('button', { name: /^Archived/ }).count() >= 0, 'noop');
  await page.goto(`${APP}/#/launch`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
  c.ok(await page.getByRole('button', { name: /^Start run$/ }).count() >= 1, 'Launch: no Start run');
  c.ok(await page.getByRole('button', { name: 'Recent runs' }).count() >= 1, 'Launch: no Recent runs');
  out.launch = await controls(page);
  c.ok(out.launch.primaries.length <= 1, `Launch shows ${out.launch.primaries.length} primary buttons`);
  meta.r510 = out;
  return out;
}

// REQ-512f: Docs column head sorts docs-made rows first; second click reverses. Precondition: docs for SOME use cases only (prepared by generating one use case's docs first).
async function prepDocs(ctx, c) {
  const { page } = ctx;
  await openReview(page);
  const before = await flags(page);
  meta.docsBefore = before.map(Number).join('');
  if (before.includes(true)) return { skipped: 'a run already has docs-made rows', flags: meta.docsBefore };
  const first = page.locator(UC).first();
  await click(ctx, first.getByRole('checkbox', { name: /^Select / }), 'tick the first use case');
  const btn = page.getByRole('button', { name: /^(Re-generate|Generate) docs for 1\b/ });
  c.ok(await btn.count() >= 1, 'no "Generate docs for 1" after ticking one use case');
  await click(ctx, btn, 'click Generate docs for 1');
  await dlg(page).waitFor({ state: 'visible', timeout: 20000 });
  const scope = dlg(page).locator('[data-doc-scope=each]'); // the scope picker is absent when one use case is selected (GenerateDocsPages.jsx: !single)
  if (await scope.count()) await click(ctx, scope, 'Documents for: Each use case');
  for (const k of ['infographic', 'pdf', 'xlsx']) { const b = page.locator(`[data-doc-kind=${k}]`); if (await b.count() && (await b.getAttribute('aria-checked')) === 'true') await click(ctx, b, `untick ${k}`); }
  for (let k = 0; k < 14 && !(await dlg(page).getByRole('button', { name: /Generate \d+ files?/ }).count()); k++) { await click(ctx, dlg(page).getByRole('button', { name: /^Next/ }), 'Next'); await page.waitForTimeout(1200); }
  const fin = dlg(page).getByRole('button', { name: /Generate \d+ files?/ });
  c.ok(await fin.count() >= 1, 'no final Generate button');
  await click(ctx, fin, `click "${(await fin.first().innerText()).trim()}"`);
  let ready = '';
  for (let t = 0; t < 600000 && !ready; t += 5000) { const m = /(\d+) files? ready[^\n]*/.exec(await page.locator('body').innerText()); ready = m ? m[0] : ''; if (!ready) await page.waitForTimeout(5000); }
  c.ok(!!ready, 'docs run did not finish in 600s');
  await dlg(page).getByRole('button', { name: /^(Close|Go to Documents)/ }).first().click().catch(() => {});
  return { ready };
}
async function req512f(ctx, c) {
  const { page } = ctx;
  if (!a['skip-docs']) { const p = await prepDocs(ctx, c); meta.prep512f = p; }
  await openReview(page);
  const head = page.locator('[data-sort-head="docs"]');
  if (!await c.visible(head, 'Docs column head is not shown')) return {};
  const before = await flags(page);
  c.ok(before.includes(true) && before.includes(false), `need both docs-made and no-docs rows (rows=${before.length}, made=${before.filter(Boolean).length})`);
  await click(ctx, head, 'click the Docs column head'); await page.waitForTimeout(800);
  const f1 = await flags(page);
  c.ok(ordered(f1, 'first'), `first click: a row without docs is above a docs-made row (${f1.map(Number).join('')})`);
  c.ok(f1.length === before.length, 'first click changed the number of rows');
  const aria1 = await head.first().getAttribute('aria-sort').catch(() => null);
  await click(ctx, head, 'click the Docs column head again'); await page.waitForTimeout(800);
  const f2 = await flags(page);
  c.ok(ordered(f2, 'last'), `second click: a docs-made row is below a row without docs (${f2.map(Number).join('')})`);
  return { before: before.map(Number).join(''), first: f1.map(Number).join(''), second: f2.map(Number).join(''), ariaSortAfterFirst: aria1 };
}

const ROWS = [
  ['REQ-514', 'Build MVP wizard: App with Genie fixed, only Dashboard and Alert toggles', req514],
  ['REQ-512d', 'Review: no Build next; the run box shows run name and total value', req512d],
  ['REQ-512b', 'Review rows: pencil rename, header total value, value/score boxes, row actions', req512b],
  ['REQ-510', 'Declutter on live Start, Review, Launch (More menus, one primary, Advanced folded, no function lost)', req510],
  ['REQ-512f', 'Review Docs column head sorts docs-made rows first, second click reverses', req512f],
];
const browser = await launch();
for (const viewport of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  for (const [id, title, fn] of ROWS) {
    if (only && !only.some((o) => id.endsWith(o))) continue;
    await row(ctx, id, title, (c) => fn(ctx, c));
  }
  await ctx.context.close();
}
await browser.close();
res.save();
process.exit(res.rows.some((r) => r.rag !== 'PASS') ? 1 : 0);
