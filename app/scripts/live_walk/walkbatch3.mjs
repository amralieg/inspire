// c131 batch 3 serverless walk: one behavioural step per frontend/shell row of map_b18.tsv (+ REQ-415, 416, 542), each at 1440x900 and 1280x800.
// Run: submit_walk.py --profile my-aws --app <Inspire App URL> walkbatch3.mjs <name> -- --session <id> [--only REQ-361,...] [--mvp-app <MVP URL>]
// Honest verdicts: a missing prerequisite is FAIL "BLOCKED: ..."; a row with no UI surface says so. Shared runner and helpers: batchlib.mjs.
import { a, APP, checks, settle, trim, blocked, verdict, words, appGet, session, reviewPage, useCase, mvpUrl, noAppVerdict, NO_MVP, mvpPage, runSteps } from './batchlib.mjs';

const STEPS = [];
const step = (req, fn, o = {}) => STEPS.push({ req, fn, ...o });
const body = (page) => page.locator('body').innerText().then((t) => t.replace(/\s+/g, ' '));
const noSideways = async (c, page, vp) => { const o = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); c.ok(o <= 0, `no sideways scroll at ${vp} (overflow ${o}px)`); };
const SEARCH = (page) => page.getByRole('searchbox', { name: 'Search column names' });

// Launch page: pick the first catalog, schema and two tables the person can read, then open Data Management (filters by hand).
async function launchDM(page) {
  await page.goto(`${APP}/#/launch`, { waitUntil: 'domcontentloaded' }); await settle(page, 2500);
  const titles = () => page.locator('button[title]').evaluateAll((l) => l.map((e) => e.getAttribute('title')));
  await page.getByPlaceholder(/Contoso|Acme/).first().fill('Walk').catch(() => {});
  for (let i = 0; i < 4; i++) {
    const before = new Set(await titles());
    const first = i < 2 ? page.locator('button[title]').first() : null;
    if (i < 2) { if (!(await page.locator('button[title]').count())) return 'no catalog buttons on the Launch page'; await (i ? page.locator('button[title]').nth(before.size > 1 ? 1 : 0) : first).click().catch(() => {}); }
    else { const t = [...before].filter((x) => x); const target = t[t.length - 1 - (i - 2)]; await page.locator(`button[title="${target}"]`).first().click().catch(() => {}); }
    await settle(page, 1500);
  }
  await page.getByRole('button', { name: /Advanced Settings/ }).click({ timeout: 15000 }).catch(() => {});
  await page.getByRole('button', { name: /Focus on part of your data/ }).click({ timeout: 15000 }).catch(() => {});
  await page.getByRole('radio', { name: /Set filters by hand/ }).click({ timeout: 15000 }).catch(() => {});
  const ok = await page.locator('[data-data-management]').waitFor({ timeout: 20000 }).then(() => true).catch(() => false);
  return ok ? '' : 'the Data Management panel did not open (no readable catalog/tables picked)';
}
const dm = (fn) => async ({ page, vp }) => { const why = await launchDM(page); return why ? blocked(why) : fn({ page, vp }); };
const searchFor = async (page, q) => { await SEARCH(page).waitFor({ timeout: 20000 }); await SEARCH(page).fill(q); await page.locator('[data-column-hit]').first().waitFor({ timeout: 20000 }).catch(() => {}); };

step('REQ-361', dm(async ({ page, vp }) => { const c = checks();
  const h = await page.locator('[data-data-management] h3').allInnerTexts(); c.ok(JSON.stringify(h) === '["Relationships","Data filter"]', `section headings ${JSON.stringify(h)}`);
  const y = async (s) => (await page.locator(`[data-section="${s}"]`).boundingBox().catch(() => null))?.y ?? -1; c.ok((await y('relationships')) >= 0 && (await y('relationships')) < (await y('data-filter')), 'Relationships sits above Data filter');
  c.ok(!/Data Filters/.test(await page.locator('[data-data-management]').innerText()), 'the old step name is not shown');
  await noSideways(c, page, vp); return verdict(c, 'Relationships then Data filter, no old name, no sideways scroll'); }));
step('REQ-363', dm(async ({ page }) => { const c = checks(); await searchFor(page, 'id');
  const n = await page.locator('[data-column-hit]').count(); c.ok(n > 0, 'searching "id" lists column hits');
  c.ok(await page.locator('[data-column-search]').innerText().then((t) => /columns? in \d+ tables? match/.test(t)).catch(() => false), 'the summary counts columns and tables');
  return verdict(c, `${n} column hits with a summary`); }));
step('REQ-372', dm(async ({ page }) => { const c = checks(); await SEARCH(page).waitFor({ timeout: 20000 });
  c.ok((await page.locator('[data-search-hint]').count()) === 1, 'the search hint shows once the columns are read'); await searchFor(page, 'id');
  c.ok(/Use \* at the start or end/.test(await page.locator('[data-search-syntax]').innerText().catch(() => '')), 'the wildcard hint shows'); return verdict(c, 'hint and wildcard syntax shown'); }));
step('REQ-379', dm(async ({ page }) => { const c = checks(); await searchFor(page, '*id');
  const names = await page.locator('[data-column-hit]').evaluateAll((l) => l.map((e) => e.getAttribute('data-column-hit')));
  c.ok(names.length > 0, 'a trailing-id wildcard finds columns'); c.ok(names.every((n) => /id$/i.test(n)), `every hit ends with id: ${names.slice(0, 5).join(',')}`); return verdict(c, `${names.length} hits all ending in id`); }));
step('REQ-382', dm(async ({ page }) => { const c = checks(); const s = page.locator('[data-section="relationships"]');
  c.ok((await s.count()) === 1, 'the Relationships section is on the page'); c.ok((await s.getByRole('heading', { name: 'Relationships' }).count()) === 1, 'it has its heading');
  c.ok((await s.locator('button, [role="combobox"], select').count()) > 0, 'it offers controls to pick the tables to relate'); return verdict(c, 'Relationships section with its controls'); }));
step('REQ-122', dm(async ({ page }) => { const c = checks(); const s = page.locator('[data-section="data-filter"]');
  c.ok((await s.count()) === 1, 'the Data filter section is present'); c.ok((await s.locator('table').count()) === 0, 'the Data filter section shows no table (columns and a read-only tree)'); c.ok((await s.locator('[data-table-tree]').count()) === 1, 'the read-only picked-table tree is present'); await searchFor(page, 'id');
  c.ok((await s.locator('table').count()) === 0, 'still no table after a search'); return verdict(c, 'Data filter lists columns and the read-only tree, no table element'); }));
step('REQ-385', dm(async ({ page }) => { const c = checks(); await searchFor(page, 'id');
  const box = page.getByRole('checkbox', { name: 'Collapse names' }); c.ok(await box.isChecked().catch(() => false), 'Collapse names is ticked by default');
  const d = await page.locator('[data-column-hit] [data-dotted-name]').allInnerTexts(); c.ok(d.length > 0 && d.every((t) => t.startsWith('<..>')), `rows collapsed: ${d.slice(0, 2).join(' | ')}`);
  await box.uncheck().catch(() => {}); const e = await page.locator('[data-column-hit] [data-dotted-name]').allInnerTexts(); c.ok(e.length > 0 && e.every((t) => !t.startsWith('<..>')), 'unticking expands every row'); return verdict(c, 'collapsed by default, expands on untick'); }));
step('REQ-376', dm(async ({ page }) => { const c = checks(); const s = page.locator('[data-section="relationships"]');
  const link = s.getByRole('button', { name: /^Link$/ }); if (!(await link.count())) return blocked('no Link button in Relationships (needs two tables with a shared column)');
  await link.first().click(); await settle(page, 800);
  c.ok((await page.getByRole('button', { name: /Add link/ }).count()) === 0, 'no Add link step'); c.ok((await page.getByRole('button', { name: /^Done$/ }).count()) === 0, 'no Done step'); return verdict(c, 'one click on Link, no Add link or Done'); }));
step('REQ-370', dm(async ({ page }) => { const c = checks(); const t = await page.locator('[data-section="relationships"]').innerText();
  const mv = await page.locator('[data-metric-views]').count(); if (!mv) return blocked('the picked tables hold no metric views, so the one-line metric-view note cannot be exercised'); c.ok(!/metrics_\d/.test(t) || mv === 1, 'metric views are named once'); return verdict(c, 'metric views named once'); }));
step('REQ-378', async ({ page }) => { const c = checks(); await page.goto(`${APP}/#/launch`, { waitUntil: 'domcontentloaded' }); await settle(page, 2500);
  await page.context().setOffline(true); await page.locator('button[title]').first().click().catch(() => {}); await settle(page, 2500);
  const t = await body(page); await page.context().setOffline(false);
  c.ok(!/TypeError|Failed to fetch|NetworkError|Load failed/.test(t), `no raw browser error text: ${trim(t.match(/.{0,40}(TypeError|Failed to fetch|NetworkError).{0,40}/)?.[0] || '', 90)}`); return verdict(c, 'offline click shows no raw network error'); }, { expectedBad: [/ERR_INTERNET_DISCONNECTED|Failed to load resource/i] });
step('REQ-366', async ({ page }) => { const c = checks(); await page.goto(`${APP}/#/runs`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
  const p = page.locator('[data-run-profile]'); const n = await p.count(); if (!n) return blocked('no run on the Start page carries a business profile');
  c.ok(/^Profile: \S/.test((await p.first().innerText()).trim()), 'a run shows "Profile: <name>"');
  const run = p.first().locator('xpath=ancestor::*[@data-run][1]'); await run.getByRole('button').last().click().catch(() => {});
  const item = page.getByRole('menuitem', { name: 'Download profile' }); c.ok((await item.count()) === 1 && (await item.getAttribute('aria-disabled')) !== 'true', 'Download profile is offered and enabled');
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }).catch(() => null), item.click().catch(() => {})]);
  c.ok(!!dl && /^inspire_profile_.+\.json$/.test(dl.suggestedFilename()), `download is ${dl?.suggestedFilename?.() ?? 'missing'}`); return verdict(c, 'profile shown and downloaded as inspire_profile_<name>.json'); });
step('REQ-441a', async ({ page }) => { const c = checks(); const sid = await session(); if (!sid) return blocked('no session');
  const r = await appGet(APP, `/api/defaults`); c.ok(r.status === 200, `/api/defaults ${r.status}`);
  const w = JSON.stringify(r.json || {}).match(/"(?:value|bulk|calc)[A-Za-z]*(?:Workers|Parallel|Concurrency)[A-Za-z]*":\s*(\d+)/i);
  return w ? { ok: Number(w[1]) === 4, evidence: `bulk-value workers default = ${w[1]}` } : blocked('the worker count is not exposed to the App UI or /api/defaults (no live surface)'); });
step('REQ-442', async ({ page }) => { const c = checks(); if (!(await reviewPage(page))) return blocked('no session'); const uc = await useCase(page); if (!uc) return blocked('no use case rows');
  await page.goto(`${APP}/#/build/${await session()}/${uc}`, { waitUntil: 'domcontentloaded' }); await settle(page, 3000);
  const open = page.getByRole('button', { name: /value|Calculate/i }).first(); await open.click({ timeout: 15000 }).catch(() => {});
  const d = page.getByRole('dialog').first(); await d.waitFor({ timeout: 20000 }).catch(() => {});
  const btn = d.getByRole('button', { name: /Calculate now/ }); c.ok((await btn.count()) >= 1, 'the value dialog offers Calculate now'); c.ok((await btn.first().isEnabled().catch(() => false)), 'Calculate now is enabled on the first page'); return verdict(c, 'Calculate now offered and enabled on the first page'); });
step('REQ-457a', async ({ page }) => { const c = checks(); if (!(await reviewPage(page))) return blocked('no session'); const uc = await useCase(page); if (!uc) return blocked('no use case');
  await page.goto(`${APP}/#/build/${await session()}/${uc}`, { waitUntil: 'domcontentloaded' }); await settle(page, 3000);
  await page.getByRole('button', { name: /Build custom|Customi[sz]e|Build App|Build/ }).first().click({ timeout: 15000 }).catch(() => {});
  const d = page.getByRole('dialog').first(); await d.waitFor({ timeout: 20000 }).catch(() => {}); const t = await d.innerText().catch(() => '');
  c.ok(/How should I build the App\?/.test(t), 'first step asks "How should I build the App?"'); c.ok(/Standard/.test(t) && /Advanced/.test(t), 'Standard and Advanced are offered');
  c.ok(!/\bMeasure\b/.test(await d.locator('[data-wizard-rail]').innerText().catch(() => '')), 'Measure is not a step in the rail'); return verdict(c, 'How should I build the App? with Standard and Advanced, no Measure step'); });
step('REQ-459', async ({ page }) => { const c = checks(); if (!(await reviewPage(page))) return blocked('no session');
  const t = await body(page); c.ok(!/\bDBUs?\b/.test(t), 'no DBU text on the Review page'); c.ok((await page.locator('[data-asset="dbus"]').count()) === 0, 'no dbus asset flag'); return verdict(c, 'no DBU text or flag on Review'); });
step('REQ-481', async ({ page }) => { const c = checks(); if (!(await reviewPage(page))) return blocked('no session');
  const n = await page.locator('[data-value-disclaimer]').count(); if (!n) return blocked('no value disclaimer on Review (no calculated values on this session)');
  c.ok(n === 1, `one disclaimer node (${n})`); const t = (await page.locator('[data-value-disclaimer]').innerText()).trim(); c.ok(t.length > 60, `full disclaimer text: ${trim(t, 60)}`);
  const amt = page.locator('[data-value-line-amount]').first(); if (await amt.count()) c.ok((await page.locator('[data-value-disclaimer]').boundingBox()).y < (await amt.boundingBox()).y, 'the disclaimer sits above the amounts'); return verdict(c, 'one full disclaimer above the amounts'); });
step('REQ-482', async ({ page }) => { const c = checks(); await page.goto(`${APP}/#/launch`, { waitUntil: 'commit' });
  const spin = await page.locator('[role="status"], [data-busy-note], [class*="spin"], svg.animate-spin').first().waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
  c.ok(spin, 'a wait state shows a spinning element during the page load'); return verdict(c, 'a spinner shows while the page loads'); });
step('REQ-508', async ({ page }) => { const c = checks(); await page.goto(`${APP}/#/launch`, { waitUntil: 'domcontentloaded' }); await settle(page, 2000);
  const t = await page.evaluate(() => { const s = getComputedStyle(document.documentElement); const g = (n) => s.getPropertyValue(n).trim(); return { primary: g('--primary') || g('--color-primary'), radius: g('--radius') || g('--radius-md'), z: g('--z-modal') || g('--z-dialog'), motion: g('--motion-fast') || g('--duration-fast') || g('--ease') }; });
  c.ok(!!t.primary, `primary token set (${t.primary})`); c.ok(!!t.radius, `radius token set (${t.radius})`); return verdict(c, `tokens live in the served CSS: primary ${t.primary}, radius ${t.radius}`); });
step('REQ-512d', async ({ page }) => { const c = checks(); if (!(await reviewPage(page))) return blocked('no session');
  c.ok((await page.locator('[data-build-next]').count()) === 0, 'no Build next panel'); c.ok((await page.locator('[data-build-next-row]').count()) === 0, 'no Build next rows');
  c.ok((await page.locator('[data-run-box]').count()) >= 1, 'the run box is shown instead'); return verdict(c, 'run box, no Build next panel'); });
step('REQ-512f', async ({ page }) => { const c = checks(); if (!(await reviewPage(page))) return blocked('no session');
  const docs = await page.locator('[data-use-case-row]').filter({ hasText: /Docs made/ }).count(); const rows = await page.locator('[data-use-case-row]').count();
  const sid = await session(); const r = await appGet(APP, `/api/inspire/implement/usecase-assets?session=${sid}`); const flagged = JSON.stringify(r.json || {}).match(/docs_generated_at"?:\s*"?\d/g)?.length || 0;
  if (!flagged) return blocked('no use case with saved docs in this session, so the Docs made fallback cannot be exercised'); c.ok(docs > 0, `${docs} of ${rows} rows show Docs made while ${flagged} have docs saved`); return verdict(c, `${docs} rows show Docs made`); });
step('REQ-529', async ({ page }) => { const c = checks(); if (!(await reviewPage(page))) return blocked('no session');
  const t = await body(page); c.ok(!/Genie Code/.test(t), 'no "Genie Code" wording on Review'); await page.goto(`${APP}/#/runs`, { waitUntil: 'domcontentloaded' }); await settle(page, 3000); c.ok(!/Genie Code/.test(await body(page)), 'no "Genie Code" on the Start page'); return verdict(c, 'Databricks AI wording, no Genie Code'); });
step('REQ-552', async ({ page }) => { const c = checks(); await page.goto(`${APP}/#/launch`, { waitUntil: 'domcontentloaded' }); await settle(page, 2500);
  await page.getByRole('button', { name: /Settings/ }).first().click({ timeout: 15000 }).catch(() => {});
  const box = page.getByRole('checkbox', { name: /tune values|data processed/i }); if (!(await box.count())) return blocked('the tune-values Settings option is not reachable from the Launch page');
  c.ok(await box.isChecked(), 'ticked by default'); await box.uncheck(); await page.reload({ waitUntil: 'domcontentloaded' }); await settle(page, 2500);
  await page.getByRole('button', { name: /Settings/ }).first().click().catch(() => {}); c.ok(!(await box.isChecked().catch(() => true)), 'an untick persists'); await box.check().catch(() => {}); return verdict(c, 'default ticked, untick persists (restored)'); });
step('REQ-563', async ({ page }) => blocked('PDF export categories are produced by the Results export, a file download this walk does not parse; covered by c44PdfCat only'));
step('REQ-593g', async ({ page }) => blocked('one card page per use case is inside the exported PDF; the walk cannot read PDF pages'));

// App shell (the generated MVP App)
step('REQ-350', async ({ page }) => { const c = checks(); if (!(await mvpPage(page))) return blocked(NO_MVP);
  const bar = await page.locator('header, nav, .topbar, [role="banner"]').allInnerTexts(); c.ok(!/\bAgent\b/.test(bar.join(' ')), 'no Agent entry in the top bar');
  await page.locator('[data-avatar], [aria-label*="account" i], .avatar, button:has-text("Menu")').first().click({ timeout: 8000 }).catch(() => {});
  c.ok(!(await page.getByRole('menuitem', { name: /Agent/ }).count()), 'no Agent entry in the avatar menu'); return verdict(c, 'no Agent entry in top bar or avatar menu'); });
step('REQ-392', async ({ page }) => { const c = checks(); if (!(await mvpPage(page, '#/agent'))) return blocked(NO_MVP);
  c.ok(!/#\/(?:[a-z]+\/)?agent/.test(page.url()), `a deep link to Agent falls back (${page.url().replace(/^.*#/, '#')})`); c.ok(!(await page.getByRole('heading', { name: /^Agent$/ }).count()), 'no Agent heading'); return verdict(c, 'deep link falls back, no Agent page'); });
const drawerOpen = async (page) => { if (!(await mvpPage(page, '#/data'))) return NO_MVP;
  await page.locator('tbody tr, [role="row"], .list-row, .rec').first().click({ timeout: 20000 }).catch(() => {}); const d = page.locator('dialog.drawer'); await d.waitFor({ timeout: 15000 }).catch(() => {}); return (await d.count()) ? '' : 'no record opened in the drawer (no records on this MVP App)'; };
step('REQ-397', async ({ page }) => { const c = checks(); const why = await drawerOpen(page); if (why) return blocked(why); const d = page.locator('dialog.drawer');
  c.ok((await d.locator('textarea, [data-note]').count()) === 1, 'one note box'); c.ok((await d.locator('button.primary, button[data-variant="primary"]').count()) === 1, 'one primary action'); return verdict(c, 'one primary action and one note box'); });
step('REQ-398', async ({ page }) => { const c = checks(); const why = await drawerOpen(page); if (why) return blocked(why); const d = page.locator('dialog.drawer');
  const ex = d.getByRole('button', { name: /^Explain/ }); if (!(await ex.count())) return blocked('Explain is not offered (Genie off on this MVP App)'); await ex.first().click(); await settle(page, 6000);
  c.ok((await d.innerText()).length > 120, 'an explanation shows in the drawer'); return verdict(c, 'Explain answers in place'); });
step('REQ-399', async ({ page }) => { const c = checks(); const why = await drawerOpen(page); if (why) return blocked(why); const d = page.locator('dialog.drawer');
  const ex = d.getByRole('button', { name: /^Explain/ }); if (!(await ex.count())) return blocked('Explain is not offered'); await ex.first().click(); await settle(page, 4000);
  c.ok((await page.locator('[data-genie-panel], aside[aria-label*="Genie" i]').count()) === 0, 'the Genie panel did not open'); c.ok((await d.count()) === 1, 'the drawer stays open'); return verdict(c, 'Explain never opens the Genie panel'); });
step('REQ-537', async ({ page }) => { const c = checks(); if (!(await mvpPage(page, '#/focus'))) return blocked(NO_MVP);
  c.ok(!/limit must be/i.test(await body(page)), 'no "limit must be" error'); c.ok((await page.locator('[data-focus], .focus, main').count()) > 0, 'the One-by-One page renders'); return verdict(c, 'One by One renders with no limit error'); });
step('REQ-541', async ({ page }) => blocked('the viz-contract optional roles are a schema, not a screen; no live UI surface to walk (vizContract unit test only)'));

// Added by Amr (relayed): py rows with a UI behaviour
step('REQ-415', async ({ page }) => { const c = checks(); const r = await appGet(APP, '/api/defaults'); c.ok(r.status === 200, `/api/defaults ${r.status}`);
  const sid = await session(); if (!sid) return blocked('no session'); await page.goto(`${APP}/#/build/${sid}`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
  const t = await body(page); c.ok(!/AI_QUERY_FALLBACK_ERROR|function .* not found|ai_[a-z_]+ is not supported/i.test(t), 'no AI-function error on Build'); c.ok(/Databricks AI|AI/.test(t), 'the page names the AI step');
  return verdict(c, 'the App is up and Build shows no AI-function error (probe outcome is server-side)'); });
step('REQ-416', async ({ page }) => { const c = checks(); if (!(await mvpPage(page))) return blocked(NO_MVP);
  const s = await page.evaluate(() => document.querySelector('[data-app-style]')?.getAttribute('data-app-style') || ''); const k = await page.evaluate(() => document.querySelector('[data-app-kind], [data-kind]')?.getAttribute('data-app-kind') || document.querySelector('[data-kind]')?.getAttribute('data-kind') || '');
  c.ok(!!s, `the App carries a style id (data-app-style="${s}")`); c.ok(!!k, `the App carries its kind id ("${k}")`); return verdict(c, `style ${s}, kind ${k}`); });
step('REQ-542', async ({ page }) => { const c = checks(); if (!(await mvpPage(page, '#/focus'))) return blocked(NO_MVP);
  const t = await body(page); c.ok(/One by One|one-by-one/i.test(t) || (await page.locator('[data-focus], dialog').count()) > 0, 'the One-by-One wizard opens on the public page');
  const cmp = await page.getByRole('button', { name: /Compare/ }).count() + await page.getByRole('switch', { name: /Compare/ }).count(); c.ok(cmp > 0, 'a compare toggle is present'); return verdict(c, 'One-by-One wizard with compare toggle on the public page'); });
step('REQ-1405', async ({ page }) => { const c = checks(); const url = await mvpUrl(page); if (!url) return noAppVerdict(await body(page));
  c.ok(/^https:\/\//.test(url), 'the first MVP build published an App (Open App link on the use case)');
  if (!(await mvpPage(page))) return blocked(NO_MVP);
  const t = await body(page); c.ok(t.length > 0 && !/not found|404/i.test(t.slice(0, 200)), 'the App page loads');
  c.ok((await page.getByRole('button', { name: /Genie|Ask/ }).count()) > 0 || /Genie/.test(t), 'the App carries its Genie Agent entry'); return verdict(c, 'the first MVP built an App with its Genie Agent'); });

await runSteps(STEPS, { name: 'batch3' });
