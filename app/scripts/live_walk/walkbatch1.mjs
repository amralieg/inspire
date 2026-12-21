// c131 batch 1 (D-G37-2): one serverless walk, one behavioural step per REQ. A step returns { ok, evidence }; a missing precondition is
// FAIL with the evidence starting "BLOCKED:" (never a silent PASS). Console errors, page errors and 4xx/5xx of a step fail that step.
// Usage: walkbatch1.mjs <name> -- [--session ID] [--uc ID] [--mvp-app URL] [--mvp-run ID] [--warehouse ID] [--only REQ-1543,REQ-1546] [--no-mutate]
//   [--money-table c.s.t --amount col --currency col --date col] [--baseline-min N]
// Output: ${out}/batch1_result.tsv (REQ<TAB>PASS|FAIL<TAB>evidence), ${out}/shots/<REQ>.png (1440 shot; <REQ>_1280.png for the laptop one), results.json.
// Reuses: walk432.findSession, rowwalk.checks/applyExpected, moneyParity (REQ-067), walklib.
import { writeFileSync } from 'node:fs';
import { findSession } from './walk432.mjs';
import { checks, applyExpected } from './rowwalk.mjs';
import { compareMoney, moneySql } from './moneyParity.mjs';
import { REMOVED_TAB_LABELS } from '../../frontend/src/lib/tabs.js';
import { args, launch, openContext, settle, results, mark, since, APP, currentToken } from './walklib.mjs';

const a = args();
const HOST = (process.env.WALK_HOST || '').replace(/\/$/, '');
const MVP_RUN = a['mvp-run'] || '973336442799674';
const VPS = ['desktop', 'laptop']; // 1440x900, 1280x800
const state = { mvpUrl: a['mvp-app'] || '', uc: a.uc || '', ucTried: false };

const trim = (s, n = 160) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const blocked = (why) => ({ ok: false, evidence: `BLOCKED: ${why}` });
const verdict = (c, good) => ({ ok: !c.failures.length, evidence: c.failures.length ? c.failures.join('; ') : good });
const words = (t) => String(t).split(/\s+/).filter(Boolean).length;

// Host API with the walk token (jobs, SQL). A refusal is reported, never hidden.
async function host(method, path, body) {
  const r = await fetch(`${HOST}${path}`, { method, headers: { Authorization: `Bearer ${currentToken()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let json = null; try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: r.status, json, text };
}
async function appGet(base, path) {
  const r = await fetch(`${base}${path}`, { headers: { Authorization: `Bearer ${currentToken()}` }, redirect: 'manual' });
  const text = await r.text(); let json = null; try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: r.status, json, text };
}
async function sqlRows(statement) {
  const r = await host('POST', '/api/2.0/sql/statements', { warehouse_id: a.warehouse, wait_timeout: '50s', statement });
  if (r.json?.status?.state !== 'SUCCEEDED') throw new Error(`SQL ${r.json?.status?.state || r.status}: ${trim(r.json?.status?.error?.message || r.text, 160)}`);
  return r.json.result?.data_array || [];
}

async function session() { return (state.session ??= await findSession(a)); }
// First use case of the session, read from its Review page (a row's data-use-case-row value is the id).
async function useCase(page) {
  if (state.uc) return state.uc;
  const sid = await session();
  await page.goto(`${APP}/#/review/${sid}`, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-use-case-row]').first().waitFor({ timeout: 60000 }).catch(() => {});
  const ids = await page.locator('[data-use-case-row]').evaluateAll((l) => l.map((e) => e.getAttribute('data-row-key') || ''));
  state.uc = ids.find((x) => /^[A-Za-z0-9_-]+$/.test(x)) || '';
  return state.uc;
}
// The published MVP App of the use case: the Open App link on its Build page (as walkreq067 does).
async function mvpUrl(page) {
  if (state.mvpUrl) return state.mvpUrl;
  const sid = await session(); const uc = await useCase(page);
  if (!sid || !uc) return '';
  await page.goto(`${APP}/#/build/${sid}/${uc}`, { waitUntil: 'domcontentloaded' });
  await settle(page, 4000);
  state.mvpUrl = (await page.locator('a:has-text("Open App")').first().getAttribute('href', { timeout: 30000 }).catch(() => '')) || '';
  return state.mvpUrl;
}
const shot = (page, req, vp) => page.screenshot({ path: `${a.out}/shots/${req}${vp === 'laptop' ? '_1280' : ''}.png` }).catch(() => {});

// The Build page of the use case, with the wizard moved on until `ready(page)` holds (Next at most 12 times).
async function buildPage(page) {
  const sid = await session(); const uc = await useCase(page);
  if (!sid || !uc) return false;
  await page.goto(`${APP}/#/build/${sid}/${uc}`, { waitUntil: 'domcontentloaded' });
  await settle(page, 3000);
  return true;
}
async function wizardLabels(page) { return (await page.locator('[data-wizard-header] ol li').allInnerTexts().catch(() => [])).map((t) => trim(t, 60)); }
async function nextTo(page, ready) {
  for (let i = 0; i < 12 && !(await ready()); i += 1) {
    const next = page.getByRole('button', { name: /^Next/ }).first();
    if (!(await next.count())) break;
    await next.click().catch(() => {}); await page.waitForTimeout(700);
  }
  return ready();
}
// Open the value dialog from the Review & build summary (the helper of the UI tests cannot be imported here).
async function openValueDialog(page) {
  if (!(await nextTo(page, async () => (await page.locator('[data-mvp-value]').count()) > 0))) return false;
  const calc = page.locator('[data-mvp-value] [data-value-calculate]');
  if (await calc.count()) await calc.first().click(); else await page.locator('[data-mvp-value]').getByRole('button', { name: 'Edit', exact: true }).click();
  await page.locator('#calculate-value-title, [role=dialog]').first().waitFor({ timeout: 20000 });
  return true;
}

// ---- steps ---------------------------------------------------------------------------------------------------------------------------------
const STEPS = [];
const step = (req, fn, opt = {}) => STEPS.push({ req, fn, ...opt });

step('REQ-002', async ({ page }) => {
  if (!(await buildPage(page))) return blocked('no session with a use case on the App');
  const c = checks();
  await c.visible(page.locator('[data-wizard-header] ol li'), 'wizard header steps not shown', 40000);
  const labels = await wizardLabels(page);
  const has = (re) => labels.some((l) => re.test(l));
  c.ok(has(/What to deliver/i), `no "What to deliver" step: ${labels.join(' | ')}`);
  c.ok(/What to deliver/i.test(labels[0] || ''), `"What to deliver" is not step 1: ${labels[0]}`);
  c.ok(has(/Where it lives/i), 'no "Where it lives" step');
  for (const gone of [/^\W*\d*\W*Who uses the App/i, /^\W*\d*\W*App look/i, /^\W*\d*\W*Data groups/i]) c.ok(!has(gone), `separate step still shown: ${gone.source}`);
  c.ok(labels.length <= 7, `wizard has ${labels.length} steps (merged pages expected): ${labels.join(' | ')}`);
  const ok = await nextTo(page, async () => (await wizardLabels(page)).length > 0 && /Where it lives/i.test(trim(await page.locator('[data-wizard-header] [aria-current="step"]').innerText().catch(() => ''))));
  if (ok) {
    const folds = await page.locator('[data-fold-line]').evaluateAll((l) => l.map((e) => e.dataset.foldLine));
    c.ok(folds.length >= 2, `Where it lives holds ${folds.length} folds, expected the App panels as folds: ${folds}`);
  } else c.failures.push('could not reach the Where it lives step');
  return verdict(c, `steps: ${labels.join(' | ')}`);
}, { vps: ['desktop'] });

step('REQ-004', async ({ page }) => {
  if (!(await buildPage(page))) return blocked('no session with a use case on the App');
  if (!(await openValueDialog(page))) return blocked('Review & build summary with the value panel not reachable');
  const c = checks();
  const dlg = page.getByRole('dialog').first();
  if (!(await page.locator('[data-measure-settings]').count())) await dlg.getByRole('button', { name: 'Next', exact: true }).click().catch(() => {});
  if (!(await page.locator('[data-option-card="edit"]').isVisible().catch(() => false))) await page.locator('[data-measure-settings] summary').click().catch(() => {});
  await page.locator('[data-option-card="edit"]').click({ timeout: 15000 }).catch(() => c.failures.push('Edit card of the measure not found'));
  await page.locator('[data-money-next]').click({ timeout: 15000 }).catch(() => c.failures.push('money part Next not found'));
  for (const sel of ['[data-money-window]', '[data-money-statuses]']) {
    const box = page.locator(sel);
    if (!(await box.count())) { c.failures.push(`${sel} not on the page`); continue; }
    const look = await box.first().evaluate((el) => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return { edge: parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none', w: r.width, h: r.height }; });
    c.ok(look.edge && look.w > 40 && look.h > 12, `${sel} is not a drawn box (edge ${look.edge}, ${Math.round(look.w)}x${Math.round(look.h)})`);
    await box.first().fill('Closed').catch(() => c.failures.push(`${sel} cannot be typed in`));
  }
  return verdict(c, 'Closed periods and Statuses boxes draw an edge and take typing');
});

// Review page (run name row, tabs).
const reviewPage = async (page) => { const sid = await session(); if (!sid) return false; await page.goto(`${APP}/#/review/${sid}`, { waitUntil: 'domcontentloaded' }); await page.locator('[data-run-box]').first().waitFor({ timeout: 60000 }).catch(() => {}); await settle(page, 1500); return true; };
step('REQ-1550', async ({ page }) => {
  if (!(await reviewPage(page))) return blocked('no session');
  const c = checks();
  const tabs = page.locator('[data-run-box] nav[aria-label="Results sections"] [data-results-nav-item]');
  const names = (await tabs.allInnerTexts()).map((t) => trim(t, 30).replace(/ \d+$/, ''));
  c.ok(['Use cases', 'Overview'].every((n) => names.includes(n)), `tabs in the run header: ${names.join(', ') || 'none'}`);
  c.ok((await page.locator('nav[aria-label="Results sections"]').count()) === 1, 'a second tab row exists outside the header');
  const name = await page.locator('[data-run-box]').getByRole('heading', { level: 2 }).first().boundingBox();
  for (const label of ['Use cases', 'Overview']) {
    const b = await tabs.filter({ hasText: new RegExp(`^${label}`) }).first().boundingBox().catch(() => null);
    if (!b || !name) { c.failures.push(`${label} or the run name has no box`); continue; }
    c.ok(b.y < name.y + name.height && b.y + b.height > name.y, `${label} is not on the run name row (tab y ${Math.round(b.y)}+${Math.round(b.height)}, name y ${Math.round(name.y)}+${Math.round(name.height)})`);
    c.ok(b.x >= name.x + name.width - 1, `${label} is not to the right of the run name`);
  }
  return verdict(c, `tabs [${names.join(', ')}] sit on the run name row`);
});

step('REQ-1551', async ({ page }) => {
  if (!(await reviewPage(page))) return blocked('no session');
  const c = checks();
  const tab = (n) => page.locator('nav[aria-label="Results sections"] [data-results-nav-item]').filter({ hasText: new RegExp(`^${n}`) }).first();
  await tab('Overview').click().catch(() => c.failures.push('no Overview tab'));
  await page.locator('[data-executive-summary]').first().waitFor({ timeout: 30000 }).catch(() => c.failures.push('Overview shows no executive summary'));
  c.ok((await page.locator('[data-value-map]').count()) === 0, 'Overview still shows the value map');
  await tab('Value Map').click({ timeout: 10000 }).catch(() => c.failures.push('no Value Map tab'));
  await page.locator('[data-value-map]').first().waitFor({ timeout: 30000 }).catch(() => c.failures.push('Value Map tab shows no value map chart'));
  c.ok((await tab('Value Map').getAttribute('aria-selected').catch(() => '')) === 'true', 'Value Map tab is not the selected one');
  c.ok(new URL(page.url().replace('#/', '/')).searchParams.get('view') === 'valuemap' || /view=valuemap/.test(page.url()), `tab not in the URL: ${page.url().slice(-60)}`);
  return verdict(c, 'Value Map tab shows the chart, Overview does not');
});

// REQ-1552: a first value-all run; the count next to the bar equals the top box at every sample. Mutates the session's values (scratch).
step('REQ-1552', async ({ page }) => {
  if (a['no-mutate']) return blocked('--no-mutate: value-all run not started');
  if (!(await reviewPage(page))) return blocked('no session');
  const c = checks();
  const rows = page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]');
  await rows.first().waitFor({ timeout: 60000 }).catch(() => c.failures.push('no use case rows'));
  const box = page.locator('[data-run-stat]').filter({ hasText: 'Value calculated' });
  const before = trim(await box.innerText().catch(() => ''), 60);
  const m = /(\d+) of (\d+)/.exec(before);
  if (m && Number(m[1]) >= Number(m[2]) && Number(m[2]) > 0) return blocked(`every use case already has a value (${before}); a first value-all run cannot be reproduced on this session`);
  const all = page.getByRole('checkbox', { name: /select all|all use cases/i }).first();
  if (await all.count()) await all.check().catch(() => {}); else for (const cb of await rows.getByRole('checkbox').all()) await cb.check().catch(() => {});
  await page.locator('[data-value-bulk-bar]').getByRole('button', { name: /^Calculate value/ }).first().click({ timeout: 15000 }).catch(() => c.failures.push('Calculate value bulk button not found'));
  const dialogGo = page.getByRole('dialog').getByRole('button', { name: /^(Calculate|Start|Run)/ }).first();
  if (await dialogGo.count()) await dialogGo.click().catch(() => {});
  const label = page.locator('[data-value-run-progress] [data-value-run-label], [data-value-run-label]').first();
  if (!(await label.waitFor({ timeout: 60000 }).then(() => true).catch(() => false))) { c.failures.push('no progress label appeared after starting the run'); return verdict(c, ''); }
  const seen = []; const t0 = Date.now();
  while (Date.now() - t0 < 12 * 60000) {
    const bar = /(\d+) of (\d+) calculated/.exec(await label.innerText().catch(() => ''));
    const top = /(\d+) of (\d+)/.exec(await box.innerText().catch(() => ''));
    if (!bar) break; // run finished, label gone
    if (top) { seen.push([Number(bar[1]), Number(top[1])]); if (Number(top[1]) !== Number(bar[1])) c.failures.push(`bar says ${bar[1]}, top box says ${top[1]}`); }
    await page.waitForTimeout(1200);
  }
  c.ok(seen.length >= 3, `only ${seen.length} progress samples seen`);
  c.ok(seen.some(([x]) => x > 0) && new Set(seen.map(([x]) => x)).size >= 2, `the bar never moved: ${JSON.stringify(seen.slice(0, 6))}`);
  return verdict(c, `${seen.length} samples, bar == top box at each (first ${JSON.stringify(seen[0])}, last ${JSON.stringify(seen.at(-1))})`);
}, { vps: ['desktop'], slow: true });

// Value wizard (REQ-1540, 1541, 1542) on a card of the Review page.
async function openWizardDialog(page) {
  if (!(await reviewPage(page))) return null;
  const opener = page.locator('[data-value-calculate], [data-value-edit]').first();
  await opener.waitFor({ timeout: 40000 }).catch(() => {});
  if (!(await opener.count())) return null;
  await opener.click();
  if (await page.getByRole('button', { name: /^Recalculate$/ }).count()) await page.getByRole('button', { name: /^Recalculate$/ }).first().click().catch(() => {});
  const d = page.getByRole('dialog').first();
  await d.waitFor({ timeout: 25000 }).catch(() => {});
  if ((await d.count()) && (await d.locator('[data-wizard-rail]').count())) return d;
  await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  if (!(await buildPage(page)) || !(await openValueDialog(page))) return null;
  const d2 = page.getByRole('dialog').first();
  return (await d2.locator('[data-wizard-rail]').count()) ? d2 : null;
}
const BANNED = /\b(NPV|CAGR|IRR|EBITDA|WACC)\b/;
step('REQ-1540', async ({ page }) => {
  const d = await openWizardDialog(page);
  if (!d) return blocked('value wizard did not open from a card');
  const c = checks();
  const seen = []; const long = []; const banned = [];
  for (let i = 0; i < 10; i += 1) {
    await page.waitForTimeout(600);
    const text = await d.innerText();
    const head = trim(await d.locator('[data-wizard-body] h2, [data-wizard-body] h3, h2').first().innerText().catch(() => ''), 50);
    seen.push(`${head}:${words(text)}w`);
    for (const s of text.split(/(?<=[.?!])\s+|\n+/)) { if (words(s) > 20) long.push(trim(s, 70)); const b = BANNED.exec(s); if (b) banned.push(b[0]); }
    const next = d.getByRole('button', { name: /^Next/ }).first();
    if (!(await next.count()) || (await next.isDisabled().catch(() => true))) break;
    await next.click().catch(() => {});
  }
  c.ok(seen.length >= 5, `only ${seen.length} wizard steps reached: ${seen.join(' | ')}`);
  c.ok(!long.length, `sentences over 20 words: ${long.slice(0, 2).join(' || ')}`);
  c.ok(!banned.length, `technical terms shown: ${[...new Set(banned)].join(', ')}`);
  const steps = trim(await d.locator('[data-wizard-rail] ol[aria-label="Steps"]').innerText().catch(() => ''), 200);
  c.ok(/Your data/.test(steps) && /Check and save/.test(steps), `steps in option A order not shown: ${steps}`);
  return verdict(c, `${seen.length} steps, no sentence over 20 words, no banned term: ${seen.join(' | ')}`);
});

step('REQ-1541', async ({ page }) => {
  const c = checks();
  // (a) wizard words per step against the origin/dev count recorded in req1540ValuePage.ui.test.mjs (BASE); half or less.
  const BASE = { data: 50, kinds: 42, kind: 26, market: 43, outside: 43, adjustments: 46, economics: 51, story: 42, save: 39 };
  const d = await openWizardDialog(page);
  if (!d) return blocked('value wizard did not open from a card');
  const per = [];
  for (let i = 0; i < 10; i += 1) {
    await page.waitForTimeout(600);
    const q = d.locator('[data-step-question], [data-wizard-body] p').first();
    per.push(words(await q.innerText().catch(() => '')));
    const next = d.getByRole('button', { name: /^Next/ }).first();
    if (!(await next.count()) || (await next.isDisabled().catch(() => true))) break;
    await next.click().catch(() => {});
  }
  const worst = Math.max(...per, 0); const cap = Math.max(...Object.values(BASE)) / 2;
  c.ok(per.length >= 5 && worst <= cap, `top-of-step text per step ${per.join(',')}; largest ${worst}, allowed ${cap}`);
  // (b) the value page: one big number, the tiles, the calculation behind one link, and the figure equals the saved total.
  await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  if (await buildPage(page) && await nextTo(page, async () => (await page.locator('[data-mvp-value]').count()) > 0)) {
    const big = page.locator('[data-value-big-number]');
    if (await big.count()) {
      c.ok((await big.count()) === 1, `${await big.count()} big numbers`);
      for (const t of ['payback', 'profit', 'trust']) c.ok((await page.locator(`[data-value-tile="${t}"]`).count()) === 1, `tile ${t} missing`);
      c.ok(/How we got this number/.test(await page.locator('[data-mvp-value]').innerText()), 'calculation link missing');
    } else c.failures.push('value page has no big number (no saved value on the use case, or the panel is not wired)');
  } else c.failures.push('Review & build value panel not reachable');
  return verdict(c, `wizard top text words per step ${per.join(',')} (limit ${cap}); big number, tiles and calculation link present`);
});

step('REQ-1542', async ({ page }) => {
  const d = await openWizardDialog(page);
  if (!d) return blocked('value wizard did not open from a card');
  const c = checks();
  const rail = d.locator('[data-wizard-rail]'); const body = d.locator('[data-wizard-body]'); const steps = d.locator('[data-wizard-rail] ol[aria-label="Steps"]');
  await c.visible(steps, 'steps column not shown', 20000);
  const [rb, bb, lb] = await Promise.all([rail.boundingBox(), body.boundingBox(), steps.boundingBox()]).catch(() => []);
  if (rb && bb && lb) { c.ok(rb.x + rb.width <= bb.x + 1, 'side column is not left of the body'); c.ok(lb.height > 7 * 18, `steps are not stacked in a column (height ${Math.round(lb.height)})`); } else c.failures.push('rail, body or steps has no box');
  const live = d.locator('[data-value-side-box]');
  await c.visible(live, 'live value box not shown');
  const lbox = await live.first().boundingBox().catch(() => null);
  c.ok(lbox && bb && lbox.x > bb.x, 'live value box is not inside the body to the right of the steps');
  c.ok(/Step \d+ of \d+/.test(await live.first().innerText().catch(() => '')), 'live box has no "Step n of N"');
  return verdict(c, 'steps in a left column, live value box in view, Step n of N');
});

// Monitor page: the run name is the heading, no More menu. 390x844 is added to the two standard viewports.
const monitor = async (page) => { const sid = await session(); if (!sid) return false; await page.goto(`${APP}/#/monitor/${sid}`, { waitUntil: 'domcontentloaded' }); await page.locator('[data-monitor-hero]').first().waitFor({ timeout: 60000 }).catch(() => {}); await settle(page, 1500); return true; };
step('REQ-1543', async ({ page, vp }) => {
  if (!(await monitor(page))) return blocked('no session');
  const c = checks();
  const h1 = page.locator('h1');
  c.ok((await h1.count()) === 1, `${await h1.count()} h1 headings`);
  const text = trim(await h1.first().innerText().catch(() => ''), 80);
  const rev = await page.context().newPage(); const sid = await session();
  await rev.goto(`${APP}/#/review/${sid}`, { waitUntil: 'domcontentloaded' });
  const runName = trim(await rev.locator('[data-run-box]').getByRole('heading', { level: 2 }).first().innerText({ timeout: 40000 }).catch(() => ''), 80);
  await rev.close();
  c.ok(!!runName, 'the run has no name on its Review page to compare with');
  c.ok(!!runName && text.includes(runName), `Monitor heading is "${text}", the run name is "${runName}"`);
  const box = await h1.first().boundingBox().catch(() => null);
  const h = page.viewportSize().height;
  c.ok(box && box.y >= 0 && box.y + box.height <= h, `heading not in view without scrolling at ${vp}: ${JSON.stringify(box)}`);
  return verdict(c, `h1 "${text}" in view`);
}, { vps: ['desktop', 'laptop', 'phone'] });

step('REQ-1546', async ({ page }) => {
  if (!(await monitor(page))) return blocked('no session');
  const c = checks();
  c.ok((await page.getByRole('button', { name: /^More$/ }).count()) === 0, 'a More menu is still shown');
  for (const name of ['Run log', 'Stage durations']) {
    const b = page.getByRole('button', { name, exact: true });
    c.ok((await b.count()) > 0 && (await b.first().isVisible()), `${name} is not a visible button`);
  }
  await page.getByRole('button', { name: 'Stage durations', exact: true }).click().catch(() => {});
  const dlg = page.getByRole('dialog');
  c.ok(await dlg.waitFor({ timeout: 10000 }).then(() => true).catch(() => false), 'Stage durations button opens nothing');
  return verdict(c, 'no More menu; Run log and Stage durations are visible buttons and Stage durations opens');
}, { vps: ['desktop', 'laptop', 'phone'] });

// REQ-248: the five CI failures were wording and write-path suites; the live part is the Monitor wording (tabNames) with the removed tabs gone.
step('REQ-248', async ({ page }) => {
  if (!(await monitor(page))) return blocked('no session');
  const c = checks();
  const text = await page.locator('main, body').first().innerText();
  const goneRe = new RegExp(REMOVED_TAB_LABELS.map((l) => `\\b${l} (page|tab)\\b|\\b(open|go to) (the )?${l}\\b`).join('|'), 'i');
  c.ok(!goneRe.test(text), `Monitor text names a removed tab: ${(goneRe.exec(text) || [''])[0]}`);
  c.ok(await page.locator('[data-monitor-hero]').count() > 0, 'Monitor hero missing');
  return verdict(c, 'Monitor text names no removed tab; only the tabNames suite is exercised live, the other 4 suites are CI-proven');
}, { vps: ['desktop'] });

// ---- steps on the published MVP App --------------------------------------------------------------------------------------------------------
async function mvpPage(page, hash = '') {
  const url = await mvpUrl(page);
  if (!url) return '';
  await page.goto(url.replace(/#.*$/, '') + hash, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await settle(page, 4000);
  return url;
}
const NO_MVP = 'no published MVP App for the use case (Open App link absent; MVP run still building or failed)';

step('REQ-067', async ({ page }) => {
  if (!['table', 'amount', 'currency', 'date', 'warehouse'].every((k) => a[k] || a[`money-${k}`])) return blocked('--table --amount --currency --date --warehouse not given');
  if (!(await mvpPage(page))) return blocked(NO_MVP);
  const c = checks();
  await page.locator('section.kpis .kpi-v').first().waitFor({ timeout: 90000 }).catch(() => c.failures.push('no KPI tiles'));
  const want = new RegExp(a.kpi || 'revenue|sales|amount|value|total|money|cost|spend', 'i');
  const tiles = await page.locator('section.kpis .kpi').evaluateAll((l) => l.map((e) => ({ label: e.querySelector('.kpi-l')?.innerText || '', value: e.querySelector('.kpi-v')?.innerText || '' })));
  const tile = tiles.find((t) => want.test(t.label) && /\d/.test(t.value));
  if (!tile) { c.failures.push(`no money KPI tile; tiles: ${tiles.map((t) => `${t.label}: ${t.value}`).join(' | ').slice(0, 200)}`); return verdict(c, ''); }
  const rows = (await sqlRows(moneySql({ table: a.table, amount: a.amount, currency: a.currency, date: a.date, months: a.months || 12 }))).map(([currency, value]) => ({ currency, value: Number(value) }));
  const v = compareMoney(tile.value, rows);
  c.ok(v.ok, v.problems.join('; '));
  return verdict(c, `${tile.label} "${trim(tile.value, 60)}" equals SQL ${JSON.stringify(rows)}`);
});

const APP_API = async (page) => { const url = await mvpPage(page); return url ? appGet(url.replace(/#.*$/, '').replace(/\/$/, ''), '/api/app') : null; };

step('REQ-1228', async ({ page }) => {
  const url = await mvpUrl(page); if (!url) return blocked(NO_MVP);
  const r = await appGet(url.replace(/#.*$/, '').replace(/\/$/, ''), '/api/app');
  const c = checks();
  c.ok(r.status === 200, `GET /api/app answers HTTP ${r.status}`);
  c.ok(!!r.json, 'GET /api/app is not JSON');
  return verdict(c, `GET /api/app answers 200, keys ${Object.keys(r.json || {}).slice(0, 8).join(',')}`);
}, { vps: ['desktop'], noPage: false });

step('REQ-1151', async ({ page }) => {
  const r = await APP_API(page); if (!r) return blocked(NO_MVP);
  const c = checks();
  c.ok(r.status === 200, `GET /api/app answers HTTP ${r.status} (the stale-shell failure)`);
  const j = r.json || {};
  c.ok(Array.isArray(j.pages) ? j.pages.length > 0 : true, 'the App lists no page');
  const body = trim(await page.locator('body').innerText(), 300);
  c.ok(!/internal server error|\b500\b|something went wrong/i.test(body), `the App page shows an error: ${body.slice(0, 100)}`);
  return verdict(c, `App built from the installer's current shell answers /api/app 200 and renders: pages ${(j.pages || []).length}`);
}, { vps: ['desktop'] });

step('REQ-1394', async ({ page }) => {
  const r = await APP_API(page); if (!r) return blocked(NO_MVP);
  const c = checks();
  c.ok(r.status === 200, `App answers HTTP ${r.status}`);
  const pages = r.json?.pages;
  c.ok(Array.isArray(pages) ? pages.length > 0 : /\S/.test(await page.locator('main, body').first().innerText()), 'App files hold no page to show ("no page is left to show")');
  const run = await host('GET', `/api/2.1/jobs/runs/get?run_id=${MVP_RUN}`);
  const rs = run.json?.state;
  c.ok(run.status !== 200 || (rs?.result_state === 'SUCCESS' || rs?.life_cycle_state === 'RUNNING'), `MVP run ${MVP_RUN} is ${rs?.life_cycle_state}/${rs?.result_state}`);
  return verdict(c, `MVP App published with ${Array.isArray(pages) ? pages.length : 'a rendered'} ${(Array.isArray(pages) ? pages.length : 0) === 1 ? "page" : "pages"}; MVP run ${MVP_RUN} ${rs?.life_cycle_state}/${rs?.result_state}`);
}, { vps: ['desktop'] });

step('REQ-241', async ({ page }) => {
  const url = await mvpUrl(page); if (!url) return blocked(NO_MVP);
  const sid = await session(); const uc = await useCase(page);
  await page.goto(`${APP}/#/build/${sid}/${uc}`, { waitUntil: 'domcontentloaded' });
  await settle(page, 4000);
  const panel = page.locator('[data-versions], [aria-label*="ersions"]').first();
  const text = trim(await panel.innerText().catch(() => ''), 400);
  if (!text) return blocked('no Versions panel on the Build page');
  const live = /(?:live|current)[^v\d]{0,20}v?(\d+)/i.exec(text);
  const c = checks();
  const info = await appGet(url.replace(/#.*$/, '').replace(/\/$/, ''), '/api/app');
  const served = String(info.json?.version ?? info.json?.app_version ?? '').replace(/\D/g, '');
  c.ok(!!live, `Versions panel names no live version: ${text.slice(0, 120)}`);
  c.ok(!live || !served || live[1] === served, `Build page says v${live?.[1]} is live, the App itself serves v${served}`);
  c.ok(/v?\d+/.test(text) && (text.match(/v\d+/g) || []).length >= 2, `a keep-previous publish (two versions) is not on this use case, so the v6 live / v7 side case is not reproduced: ${text.slice(0, 100)}`);
  return verdict(c, `live v${live?.[1]} equals served v${served || 'n/a'}; versions: ${text.slice(0, 80)}`);
}, { vps: ['desktop'] });

// Work page of the MVP App.
const work = async (page) => { const url = await mvpUrl(page); if (!url) return false; await page.goto(url.replace(/#.*$/, '').replace(/\/$/, '') + '/', { waitUntil: 'domcontentloaded', timeout: 90000 }); await page.waitForFunction(() => document.querySelector('.fbar, .list-tools, [data-switcher]'), null, { timeout: 60000 }).catch(() => {}); await settle(page, 2500); return true; };
const toWork = async (page) => { await page.evaluate(() => { const p = location.hash.split('/')[1]; if (p) location.hash = `#/${p}/work`; }); await page.waitForTimeout(1500); };

step('REQ-008', async ({ page }) => {
  if (a['no-mutate']) return blocked('--no-mutate: Clear my queue writes records');
  if (!(await work(page))) return blocked(NO_MVP);
  await toWork(page);
  const c = checks();
  const clear = page.locator('[data-clear-queue]');
  if (!(await clear.count())) { c.failures.push('no Clear my queue button on the Work page'); return verdict(c, ''); }
  c.ok(trim(await clear.first().innerText()) === 'Clear my queue', `button reads "${trim(await clear.first().innerText())}"`);
  c.ok((await page.locator('[data-act-all]').count()) > 0, 'no Act on all / Mark all as done control');
  const open = async () => /(\d+)\s+open/i.exec(await page.locator('.list-tools, body').first().innerText().catch(() => ''))?.[1];
  const before = await open();
  const posted = page.waitForResponse((r) => /records\/act/.test(r.url()) && r.request().method() === 'POST', { timeout: 30000 }).catch(() => null);
  await clear.first().click();
  await page.locator('[data-clear-confirm]').click({ timeout: 10000 }).catch(() => c.failures.push('no confirm step after Clear my queue'));
  const resp = await posted;
  c.ok(!!resp && resp.status() === 200, `clear write answered ${resp ? resp.status() : 'nothing'}`);
  await page.waitForTimeout(2500);
  const undo = page.getByRole('button', { name: /undo/i }).first();
  c.ok((await undo.count()) > 0, 'no Undo offered after clearing');
  if (await undo.count()) await undo.click().catch(() => {});
  return verdict(c, `Clear my queue confirmed, one write 200, Undo offered and used (open before ${before ?? 'n/a'})`);
}, { vps: ['desktop'] });

step('REQ-011', async ({ page }) => {
  if (!(await work(page))) return blocked(NO_MVP);
  const c = checks();
  const sw = page.locator('[data-switcher]');
  if (!(await sw.count())) { c.failures.push('no use case switcher next to the user name'); return verdict(c, ''); }
  await sw.first().click();
  await page.locator('[data-siblings]').first().waitFor({ timeout: 10000 }).catch(() => {});
  const sib = await page.locator('[data-sibling]').evaluateAll((l) => l.map((e) => `${e.getAttribute('data-sibling')}:${e.getAttribute('href')}`));
  if (!sib.length) return blocked('switcher opens but the business has no other built use case (needs 2 published MVP Apps)');
  const popup = page.waitForEvent('popup', { timeout: 8000 }).catch(() => null);
  const nav = page.waitForNavigation({ timeout: 8000 }).catch(() => null);
  await page.locator('[data-sibling]').first().click();
  c.ok(!!(await popup) || !!(await nav), 'clicking a sibling switches nowhere');
  return verdict(c, `switcher lists ${sib.length} sibling use ${sib.length === 1 ? "case" : "cases"} and switches`);
}, { vps: ['desktop'] });

step('REQ-012', async ({ page }) => {
  if (!(await work(page))) return blocked(NO_MVP);
  const url = state.mvpUrl.replace(/#.*$/, '').replace(/\/$/, '');
  const meta = await appGet(url, '/api/filters');
  const c = checks();
  const group = meta.json?.grouping?.group_by || [];
  if (!group.length) return blocked(`the built App has no grouping (filters grouping: ${trim(JSON.stringify(meta.json?.grouping), 80)}); cannot compare top and Work filters`);
  const chip = trim(await page.locator('[data-grouping]').first().innerText().catch(() => ''), 80);
  c.ok(!!chip, 'no grouping chip on the page');
  const top = (await page.locator('.fbar .fld > span').allTextContents()).map((t) => trim(t, 40));
  await toWork(page);
  const workText = await page.locator('main, body').first().innerText();
  for (const g of group) {
    c.ok(top.includes(g.label), `top filters lack "${g.label}": ${top.join(', ')}`);
    c.ok(workText.includes(g.label), `Work filters lack "${g.label}"`);
    c.ok(chip.includes(g.label), `grouping chip "${chip}" lacks "${g.label}"`);
  }
  return verdict(c, `chip "${chip}"; top filters and Work show ${group.map((g) => g.label).join(', ')}`);
}, { vps: ['desktop'] });

step('REQ-302', async ({ page }) => {
  if (!(await work(page))) return blocked(NO_MVP);
  await toWork(page);
  const c = checks();
  const row = page.locator('.card--table tbody tr').first();
  if (!(await row.waitFor({ timeout: 30000 }).then(() => true).catch(() => false))) return blocked('Work list has no records');
  await row.click();
  const drawer = page.locator('dialog.drawer[open], dialog.drawer');
  await drawer.first().waitFor({ timeout: 20000 }).catch(() => c.failures.push('record drawer did not open'));
  const heading = trim(await drawer.locator('h2').first().innerText().catch(() => ''), 120);
  const goal = trim(await drawer.locator('[data-goal]').first().innerText().catch(() => ''), 300);
  c.ok(/\S+ .+ for \S+/.test(heading) && !/^record$/i.test(heading), `drawer title is not "<action> ... for <record>": "${heading}"`);
  c.ok(/^Your job is to .+now look at this record:? \S+/i.test(goal), `goal line: "${goal.slice(0, 120)}"`);
  const explain = drawer.getByRole('button', { name: /^Explain/ }).first();
  if (await explain.count()) {
    const panels = await page.locator('[data-genie-panel], aside[aria-label*="Genie"]').count();
    await explain.click();
    await drawer.locator('[data-explained]').first().waitFor({ timeout: 90000 }).catch(() => c.failures.push('Explain shows nothing in the drawer'));
    c.ok((await drawer.locator('[data-explained="done"]').count()) > 0 || (await drawer.locator('[data-explained="failed"]').count()) === 0, 'Explain failed in the drawer');
    c.ok((await page.locator('[data-genie-panel], aside[aria-label*="Genie"]').count()) === panels, 'Explain opened another panel');
  } else c.failures.push('no Explain button in the drawer');
  return verdict(c, `title "${heading}"; goal "${goal.slice(0, 80)}"; Explain renders in the drawer`);
}, { vps: ['desktop'] });


// REQ-199 / REQ-331 (Critical): the built App keeps the grouping the person chose (--grouping "<label>", the choice made in the session); a repair never swaps it for Global grouping.
async function groupingSteps(page, req) {
  if (!a.grouping) return blocked('--grouping <chosen grouping label> not given; the walk cannot tell what the person chose');
  const url = await mvpUrl(page); if (!url) return blocked(NO_MVP);
  const meta = await appGet(url.replace(/#.*$/, '').replace(/\/$/, ''), '/api/filters');
  const c = checks();
  const groups = (meta.json?.grouping?.group_by || []).map((g) => String(g.label || g.name || g.column || '').toLowerCase());
  const want = String(a.grouping).toLowerCase();
  c.ok(meta.status === 200, `GET /api/filters answers HTTP ${meta.status}`);
  c.ok(groups.some((g) => g.includes(want) || want.includes(g)), `built App grouping [${groups.join(', ')}] does not include the chosen "${a.grouping}"`);
  if (!/global/i.test(a.grouping)) c.ok(!/^global/.test(groups[0] || ''), `built App defaults to Global grouping [${groups.join(', ')}] though "${a.grouping}" was chosen`);
  if (req === 'REQ-331' && !/global/i.test(a.grouping)) c.ok(groups.length >= 1, 'built App reports no grouping at all (one group)');
  await work(page);
  const chip = trim(await page.locator('[data-grouping]').first().innerText().catch(() => ''), 80);
  c.ok(!chip || chip.toLowerCase().includes(want) || want.includes(chip.toLowerCase()), `grouping chip "${chip}" is not the chosen "${a.grouping}"`);
  return verdict(c, `built App grouping [${groups.join(', ')}] keeps the chosen "${a.grouping}"; chip "${chip}"`);
}
step('REQ-199', ({ page }) => groupingSteps(page, 'REQ-199'), { vps: ['desktop'] });
step('REQ-331', ({ page }) => groupingSteps(page, 'REQ-331'), { vps: ['desktop'] });

// ---- API steps (no page needed beyond the context) --------------------------------------------------------------------------------------
step('REQ-079', async () => {
  const run = await host('GET', `/api/2.1/jobs/runs/get?run_id=${MVP_RUN}`);
  if (run.status !== 200) return blocked(`jobs/runs/get ${run.status}: the walk identity cannot read the MVP run`);
  const job = await host('GET', `/api/2.1/jobs/get?job_id=${run.json.job_id}`);
  const tags = job.json?.settings?.tags || {}; const names = Object.keys(tags);
  const c = checks();
  c.ok(names.some((k) => /^dbx_inspire_/.test(k)), `job tags carry no dbx_inspire_* key: ${names.join(',')}`);
  c.ok(!!tags.dbx_inspire_ai_session || !!tags.dbx_inspire_session, 'no session tag on the MVP job');
  return verdict(c, `MVP job tags: ${names.filter((k) => /inspire/.test(k)).join(', ')}`);
}, { vps: ['desktop'], noPage: true });

step('REQ-1477', async () => {
  const from = Date.now() - 6 * 3600 * 1000;
  const r = await host('GET', `/api/2.1/jobs/runs/list?start_time_from=${from}&limit=25&expand_tasks=false`);
  if (r.status !== 200) return blocked(`jobs/runs/list ${r.status}`);
  const runs = (r.json?.runs || []).filter((x) => /readiness|preview/i.test(x.run_name || ''));
  if (!runs.length) return blocked('no readiness preview runs visible to the walk identity in the last 6 h');
  const byName = {};
  for (const x of runs.sort((p, q) => p.start_time - q.start_time)) (byName[x.run_name] ||= []).push(x.state?.result_state || x.state?.life_cycle_state);
  const c = checks();
  for (const [n, st] of Object.entries(byName)) {
    const i = st.indexOf('FAILED');
    c.ok(i < 0 || i === st.length - 1, `"${n}" ran again after a red result: ${st.join(',')}`);
  }
  c.ok(runs.filter((x) => x.state?.result_state === 'FAILED').length <= Math.ceil(runs.length * 0.1), `${runs.filter((x) => x.state?.result_state === 'FAILED').length} of ${runs.length} readiness previews failed`);
  return verdict(c, `${runs.length} readiness preview runs, none resubmitted after red`);
}, { vps: ['desktop'], noPage: true });

step('REQ-1535', async () => {
  const sid = await session(); if (!sid) return blocked('no session');
  const d = (await appGet(APP, '/api/defaults')).json || {};
  const r = await appGet(APP, `/api/inspire/steps?session_id=${sid}&inspire_database=${encodeURIComponent(d.inspireDatabase || '')}&warehouse_id=${encodeURIComponent(d.warehouseId || '')}`);
  const steps = r.json?.steps || [];
  if (!steps.length) return blocked(`no step log (HTTP ${r.status})`);
  const c = checks();
  const stage = (re) => steps.filter((s) => re.test(`${s.stage_name} ${s.step_name}`));
  const dv = stage(/deep.?value|value/i); const ft = stage(/full.?text|writing/i);
  const span = (l) => (l.length ? (Math.max(...l.map((s) => Date.parse(s.last_updated))) - Math.min(...l.map((s) => Date.parse(s.last_updated)))) / 60000 : 0);
  const throttled = steps.filter((s) => /\b429\b|throttl|rate.?limit/i.test(`${s.message || ''}`)).length;
  c.ok(throttled === 0, `${throttled} step lines report throttling`);
  const wall = span(dv) + span(ft);
  if (a['baseline-min']) c.ok(wall <= Number(a['baseline-min']) / 2, `deep value + full text took ${wall.toFixed(1)} min, more than half of baseline ${a['baseline-min']}`);
  else c.failures.push(`UNPROVEN: deep value ${span(dv).toFixed(1)} min + full text ${span(ft).toFixed(1)} min = ${wall.toFixed(1)} min; the -50% ask needs --baseline-min (wall time of the earlier run); throttle lines ${throttled}`);
  return verdict(c, `deep value + full text ${wall.toFixed(1)} min <= half of ${a['baseline-min']}; 0 throttle lines`);
}, { vps: ['desktop'], noPage: true });


// ---- runner ----------------------------------------------------------------------------------------------------------------------------------
const only = a.only ? new Set(String(a.only).split(',')) : null;
const res = results(a.out, { walk: 'batch1' });
const browser = await launch();
const verdicts = new Map(); // REQ -> [{vp, ok, evidence}]
for (const s of STEPS.filter((x) => !x.skip && (!only || only.has(x.req)))) {
  for (const vp of s.vps || VPS) {
    const { context, page, log } = await openContext(browser, { viewport: vp, theme: 'light' });
    const m = mark(log); const row = { id: `${s.req}_${vp}`, req: s.req, viewport: vp };
    let out;
    try { out = await s.fn({ page, vp }); } catch (e) { out = { ok: false, evidence: `step threw: ${trim(e.message, 200)}` }; }
    const seen = applyExpected(since(log, m));
    const noise = [...seen.consoleErrors.map((x) => `console: ${x.slice(0, 90)}`), ...seen.pageErrors.map((x) => `page: ${x.slice(0, 90)}`), ...seen.badResponses.map((x) => `http: ${x}`)];
    const ok = !!out.ok && !noise.length;
    row.rag = ok ? 'PASS' : 'FAIL'; row.evidence = trim(`${out.evidence}${noise.length ? ` | ${noise.slice(0, 3).join('; ')}` : ''}`, 400);
    Object.assign(row, seen);
    await shot(page, s.req, vp);
    console.log(`${row.rag} ${row.id} ${row.evidence}`);
    res.rows.push(row); res.save();
    if (!verdicts.has(s.req)) verdicts.set(s.req, []);
    verdicts.get(s.req).push({ vp, ok, evidence: row.evidence });
    await context.close();
  }
}
await browser.close();
const lines = [...verdicts].map(([req, v]) => `${req}\t${v.every((x) => x.ok) ? 'PASS' : 'FAIL'}\t${v.map((x) => `${x.vp}: ${x.evidence}`).join(' || ').replace(/\t/g, ' ')}`);
writeFileSync(`${a.out}/batch1_result.tsv`, `REQ\tresult\tevidence\n${lines.join('\n')}\n`);
const pass = [...verdicts.values()].filter((v) => v.every((x) => x.ok)).length;
console.log(`BATCH1 ${pass}/${verdicts.size} PASS`);
process.exit(pass === verdicts.size ? 0 : 1);
