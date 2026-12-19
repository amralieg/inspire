// c104w51: REQ-600 (same steps after the data choice, Standard default), REQ-601 (Classify Excluded list, bring back In, Select all / Deselect all),
// REQ-602 (every wizard wait shows a progress bar, never "takes a minute"), REQ-591 (use cases stream to the Monitoring board while the run works).
// Usage: --tables cat.sch.t1,cat.sch.t2 [--find] [--launch] [--wait-cards SECONDS]. One wizard pass per viewport (Let me choose); --find adds a Let Inspire decide pass on desktop; --launch starts a run and times the first streamed card.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { tickTables, expansions } from './walkpick.mjs';

const a = args();
const out = a.out;
const TABLES = String(a.tables || '').split(',').filter(Boolean);
const [CAT, SCH] = (TABLES[0] || '..').split('.');
const res = results(out, { walk: 'c104w51', tables: TABLES });
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const MINUTE = /takes (about |around )?(a|one|1) minute|about a minute/i;
const body = (page) => page.locator('body').innerText();

// What a wait looks like right now: progress bars with done/total, the count line, a time hint.
async function sample(page, step, ev) {
  const s = await page.evaluate(() => ({
    bars: [...document.querySelectorAll('[role=progressbar]')].map((b) => ({ now: b.getAttribute('aria-valuenow'), max: b.getAttribute('aria-valuemax'), label: b.getAttribute('aria-label') })),
    count: [...document.querySelectorAll('[data-busy-count]')].map((e) => e.innerText),
    text: document.body.innerText,
  }));
  const e = (ev.waits[step] ||= { bars: 0, counts: new Set(), maxSeen: 0, minuteHint: false, samples: 0 });
  e.samples++;
  if (s.bars.length) e.bars++;
  s.count.forEach((c) => e.counts.add(c));
  s.bars.forEach((b) => { e.maxSeen = Math.max(e.maxSeen, Number(b.max) || 0); });
  if (MINUTE.test(s.text)) e.minuteHint = true;
}

async function nextWhenReady(page, step, ev, limitMs = 300000) {
  const b = page.getByRole('button', { name: 'Next', exact: true });
  const t0 = Date.now();
  while (await b.isDisabled()) {
    await sample(page, step, ev);
    if (Date.now() - t0 > limitMs) throw new Error(`Next stayed disabled on ${step} for ${Math.round((Date.now() - t0) / 1000)} s`);
    await page.waitForTimeout(400);
  }
  await sample(page, step, ev);
  await b.click(); await settle(page, 1500);
}

const stepOf = (page) => page.locator('[data-wiz-step]').first().getAttribute('data-wiz-step').catch(() => null);
const shot = (page, name) => page.screenshot({ path: `${out}/shots/${name}.png` }).catch(() => {});

// One wizard pass. kind 'choose' picks the tables; 'find' lets Inspire decide. Returns evidence.
async function pass(ctx, vp, kind) {
  const { page } = ctx;
  const ev = { vp, kind, steps: [], waits: {}, errors: [] };
  // every progress bar that ever appears, with the wizard step it was on (catches waits shorter than one sample)
  await page.addInitScript(() => {
    window.__bars = {};
    const scan = () => { const st = document.querySelector('[data-wiz-step]')?.getAttribute('data-wiz-step') || '?'; document.querySelectorAll('[role=progressbar]').forEach((b) => { const e = (window.__bars[st] ||= { seen: 0, max: 0, counts: [] }); e.seen++; e.max = Math.max(e.max, Number(b.getAttribute('aria-valuemax')) || 0); const t = [...document.querySelectorAll('[data-busy-count]')].map((x) => x.innerText).join('|'); if (t && !e.counts.includes(t) && e.counts.length < 12) e.counts.push(t); }); };
    new MutationObserver(scan).observe(document, { subtree: true, childList: true, attributes: true });
    setInterval(scan, 100);
  });
  const push = async () => { const s = await stepOf(page); if (s && ev.steps[ev.steps.length - 1] !== s) ev.steps.push(s);
    // REQ-600: the text of the wizard step itself (not the page behind it); Advanced instructions and AI Enhanced belong to no step before Review
    if (s) { ev.stepText ||= {}; const t = await page.locator('[data-wiz-step]').first().innerText().catch(() => ''); ev.stepText[s] = t.replace(/\s+/g, ' ').slice(0, 1500); }
    return s; };
  await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
  ev.assets = assets; if (kind === 'choose') writeFileSync(`${out}/served_assets_${vp}.txt`, assets.join('\n'));
  await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
  await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
  await page.getByLabel('Business Name', { exact: true }).fill('Live walk');
  await push();
  await page.getByRole('button', { name: 'Next', exact: true }).click(); await settle(page, 2000); await push();
  if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await page.getByRole('button', { name: 'Next', exact: true }).click(); await settle(page, 2000); await push(); }
  // REQ-600: the happy path never shows Advanced instructions or AI Enhanced before the Review step
  const t = await page.locator('[data-wiz-step]').first().innerText().catch(() => ''); ev.dataStepText = t.slice(0, 600);
  ev.advancedInHappyPath = /advanced instruction|AI Enhanced/i.test(t);
  await page.locator(`[data-wiz-kind=${kind}]`).click(); await settle(page, 3000);
  if (kind === 'choose') {
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).waitFor({ timeout: 120000 });
    await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).click(); await settle(page, 3000);
    await page.getByRole('button', { name: new RegExp(`Expand .*${SCH}$`) }).click(); await settle(page, 3000);
    await tickTables(page, TABLES, '');
    await settle(page, 2000);
  }
  await nextWhenReady(page, 'data', ev); await push();
  // Classify (kind 'find' may pass through its own find step first; follow the page until the tree step shows)
  for (let k = 0; k < 40 && (await push()) !== 'tree'; k++) { if ((await stepOf(page)) === 'find') { await sample(page, 'find', ev); await page.getByRole('button', { name: 'Next', exact: true }).isEnabled() && await page.getByRole('button', { name: 'Next', exact: true }).click(); } await page.waitForTimeout(1500); }
  if ((await stepOf(page)) !== 'tree') throw new Error(`never reached Classify; on ${await stepOf(page)} :: ${(await body(page)).slice(0, 200)}`);
  // classification runs: sample the wait until the lists render
  for (let k = 0; k < 600 && !(await page.locator('[data-tree-list=in]').count()); k++) { await sample(page, 'tree', ev); await page.waitForTimeout(400); }
  await settle(page, 1500);
  // REQ-601: Excluded list, Select all / Deselect all per list, bring a table back In
  const c = ev.classify = {};
  const inL = page.locator('[data-tree-list=in]'); const outL = page.locator('[data-tree-list=out]');
  c.inList = await inL.count(); c.outList = await outL.count();
  for (const [side, L] of [['in', inL], ['out', outL]]) {
    c[`${side}SelectAll`] = await L.getByRole('button', { name: 'Select all', exact: true }).count();
    c[`${side}DeselectAll`] = await L.getByRole('button', { name: 'Deselect all', exact: true }).count();
    const boxes = L.getByRole('checkbox');
    if (await boxes.count()) {
      await L.getByRole('button', { name: 'Select all', exact: true }).click(); c[`${side}CheckedAfterSelectAll`] = await boxes.evaluateAll((l) => l.filter((x) => x.checked).length);
      await L.getByRole('button', { name: 'Deselect all', exact: true }).click(); c[`${side}CheckedAfterDeselectAll`] = await boxes.evaluateAll((l) => l.filter((x) => x.checked).length);
      c[`${side}Boxes`] = await boxes.count();
    }
  }
  c.outHeading = await outL.locator('h3').first().innerText().catch(() => '');
  c.inHeading = await inL.locator('h3').first().innerText().catch(() => '');
  // bring one Excluded item back In (a user move), then move it out again so the later steps keep the picked tables
  // nothing was left out (every table looked like business data): move the first Included node Out first, so the way back In is exercised
  if (!(await outL.locator('[data-tree-item]').count()) && (await inL.locator('[data-tree-item]').count())) {
    await inL.locator('[data-tree-item]').first().getByRole('checkbox').check();
    await inL.getByRole('button', { name: 'Exclude selected', exact: true }).click(); await settle(page, 1500);
    c.movedOutFirst = true; c.outItemsAfterExclude = await outL.locator('[data-tree-item]').count();
  }
  const outItem = outL.locator('[data-tree-item]').first();
  if (await outItem.count()) {
    const fqn = await outItem.getAttribute('data-tree-item');
    const before = await inL.locator('[data-tree-item]').count();
    await outItem.getByRole('checkbox').check();
    await outL.getByRole('button', { name: 'Include selected', exact: true }).click(); await settle(page, 1500);
    c.movedBackIn = fqn; c.inItemsBefore = before; c.inItemsAfter = await inL.locator('[data-tree-item]').count();
    c.nowInIn = (await inL.locator(`[data-tree-item="${fqn}"]`).count()) > 0;
    if (kind === 'choose') await shot(page, `REQ-601_${vp}`);
    if (c.nowInIn && !c.movedOutFirst) { await inL.locator(`[data-tree-item="${fqn}"]`).getByRole('checkbox').check(); await inL.getByRole('button', { name: 'Exclude selected', exact: true }).click(); await settle(page, 1000); }
  } else { c.noExcludedItems = true; if (kind === 'choose') await shot(page, `REQ-601_${vp}`); }
  // continue through the same steps: Links, Filters, Domains, Review
  for (let k = 0; k < 8; k++) {
    const s = await push();
    if (s === 'review' || s === 'runsPlan' || s === 'plan') break;
    if (kind === 'choose' && (s === 'links' || s === 'domains')) { await settle(page, 2500); await shot(page, `REQ-602_${vp}_${s}`); }
    await nextWhenReady(page, s, ev);
    if (await stepOf(page) === 'links' && kind === 'choose') await shot(page, `REQ-602_${vp}`);
  }
  await push();
  ev.observedBars = await page.evaluate(() => window.__bars).catch(() => null);
  ev.reviewText = (await body(page)).replace(/\s+/g, ' ').slice(0, 500);
  ev.advancedInAnyPreReviewStep = Object.entries(ev.stepText || {}).filter(([k]) => k !== 'review').filter(([, v]) => /advanced instruction|AI Enhanced/i.test(v)).map(([k]) => k);
  ev.reviewStepText = (ev.stepText || {}).review || '';
  ev.standardDefault = /Standard Discovery/i.test(await body(page)) || !/AI Enhanced.*(selected|on)\b/i.test(ev.reviewText);
  ev.moreSettingsPresent = (await page.locator('[data-wiz-more-settings]').count()) > 0;
  if (kind === 'choose') { await shot(page, `REQ-600_${vp}`); }
  return ev;
}

// REQ-591: press Start on Review, then time (seconds) until the first use case card streams onto the Monitoring board (data-live-use-case) while the run is still working.
async function launchRun(page, waitS) {
  const r = { firstCardSeconds: null, cardsMax: 0, runStillRunningAtFirstCard: null, snaps: [] };
  try {
    await page.locator('[data-wiz-start]').click();
    for (let k = 0; k < 60 && !/#\/monitor\/\d+/.test(page.url()); k++) await page.waitForTimeout(3000);
    const m = /#\/monitor\/(\d+)(?:\/(\d+))?/.exec(page.url());
    if (!m) throw new Error(`no monitor URL after Start: ${page.url().replace(APP, '')}`);
    r.session = m[1]; r.run = m[2] || null; note(`LAUNCHED session=${r.session} run=${r.run}`);
    const t0 = Date.now();
    for (let k = 0; (Date.now() - t0) / 1000 < waitS; k++) {
      const n = await page.locator('[data-live-use-case]').count().catch(() => 0);
      r.cardsMax = Math.max(r.cardsMax, n);
      if (n > 0 && r.firstCardSeconds === null) {
        r.firstCardSeconds = (Date.now() - t0) / 1000;
        const t = await body(page); r.runStillRunningAtFirstCard = !/\b(Completed|Run complete|Finished)\b/i.test(t);
        await shot(page, 'REQ-591_desktop'); break;
      }
      if (k % 20 === 0) r.snaps.push(`${Math.round((Date.now() - t0) / 1000)}s cards=${n} :: ${(await body(page)).replace(/\s+/g, ' ').slice(0, 200)}`);
      await page.waitForTimeout(3000);
    }
    if (r.firstCardSeconds === null) await shot(page, 'REQ-591_nocard');
  } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  return r;
}

const browser = await launch();
const evs = [];
for (const vp of a.launch ? ['desktop'] : ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport: vp, theme: 'light' });
  const m = mark(ctx.log);
  let ev;
  try { ev = await pass(ctx, vp, 'choose'); } catch (e) { ev = { vp, kind: 'choose', error: String(e.message).split('\n')[0].slice(0, 300) }; await shot(ctx.page, `FAIL_${vp}`); }
  if (a.launch && vp === 'desktop' && !ev.error) ev.launch = await launchRun(ctx.page, Number(a['wait-cards'] || 900));
  ev.log = since(ctx.log, m); evs.push(ev); note(`${vp} choose done ${ev.error || ev.steps.join('>')}`);
  writeFileSync(`${out}/evidence.json`, JSON.stringify(evs, (k, v) => (v instanceof Set ? [...v] : v), 1));
  if (vp === 'desktop' && a.find) {
    // fresh browser context: the first pass leaves a saved wizard draft that would reopen mid-wizard
    const ctx2 = await openContext(browser, { viewport: vp, theme: 'light' });
    const m2 = mark(ctx2.log);
    let e2;
    try { e2 = await pass(ctx2, vp, 'find'); } catch (e) { e2 = { vp, kind: 'find', error: String(e.message).split('\n')[0].slice(0, 300) }; await shot(ctx2.page, 'FAIL_find'); }
    e2.log = since(ctx2.log, m2); await ctx2.context.close(); evs.push(e2); note(`${vp} find done ${e2.error || e2.steps.join('>')}`);
    writeFileSync(`${out}/evidence.json`, JSON.stringify(evs, (k, v) => (v instanceof Set ? [...v] : v), 1));
  }
  await ctx.context.close();
}
await browser.close();
res.meta = { evidence: 'evidence.json' }; res.save();
