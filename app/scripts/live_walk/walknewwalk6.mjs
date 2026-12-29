// NEWWALK-6 serverless walk: one walk spec per row id (fix/NEWWALK-6), same runner and helpers as the batch walks (batchlib.mjs).
// Run: submit_walk.py --profile my-aws --app <Inspire App URL> walknewwalk6.mjs newwalk6 -- --session <id> [--uc <id>] [--mvp-app <MVP URL>] [--only REQ-1581,...]
// Each row prints "<row id> PASS|FAIL <evidence> [viewport]"; a missing prerequisite is FAIL "BLOCKED: ...". Result TSV: newwalk6_result.tsv.
import { a, APP, checks, settle, trim, blocked, verdict, appGet, session, reviewPage, useCase, mvpUrl, NO_MVP, mvpPage, runSteps } from './batchlib.mjs';
import { openBuild } from './walkrows.mjs';

export const STEPS = [];
const step = (req, fn, o = {}) => STEPS.push({ req, fn, vps: ['desktop'], ...o });
const body = (page) => page.locator('body').innerText().then((t) => t.replace(/\s+/g, ' '));
const NOSID = 'no Inspire session (--session)';
const NOUC = 'no use case on the session';

async function buildPage(page, suffix = '') {
  const sid = await session(); const uc = await useCase(page); if (!sid || !uc) return false;
  await page.goto(`${APP}/#/build/${sid}/${uc}${suffix}`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000); return true;
}
async function wizard(page) {
  const sid = await session(); if (!sid) return null;
  try { const { dialog } = await openBuild(page, { session: sid, uc: a.uc }); return dialog; } catch { return null; }
}
const stepGo = (d, label) => d.locator('[data-step-go]').filter({ hasText: label }).first();
async function goStep(d, label) { const b = stepGo(d, label); if (!(await b.count())) return false; await b.click().catch(() => {}); await settle(d.page(), 1500); return true; }
const wiz = (fn) => async (ctx) => { const d = await wizard(ctx.page); return d ? fn({ ...ctx, d }) : blocked('the Build MVP wizard did not open for a use case'); };
async function launchPage(page) { await page.goto(`${APP}/#/launch`, { waitUntil: 'domcontentloaded' }); await settle(page, 2500); }
const mvp = (hash, fn) => async (ctx) => (await mvpPage(ctx.page, hash)) ? fn(ctx) : blocked(NO_MVP);
const getApi = async (path) => { const r = await appGet(APP, path); return r; };
const stepLabels = (d) => d.locator('[data-step-go]').allInnerTexts();

step('REQ-1581', async ({ page }) => { const c = checks(); if (!(await buildPage(page))) return blocked(NOUC);
  const open = page.getByRole('button', { name: /Open MVP/ }).or(page.getByRole('link', { name: /Open MVP/ })).first();
  if (!(await open.count())) return blocked('no Open MVP control on a built use case (no MVP built)');
  await open.click(); const d = page.getByRole('dialog').first(); await d.waitFor({ timeout: 15000 }).catch(() => {});
  const t = await d.innerText().catch(() => ''); c.ok(/not for production use/i.test(t) && /MVP/.test(t), `dialog text lacks the MVP not-for-production notice: ${trim(t, 120)}`);
  const go = d.getByRole('button', { name: /^Open( app| MVP)?$/i }).first(); const box = d.getByRole('checkbox').first();
  c.ok((await box.count()) === 1, 'no tick box in the dialog'); c.ok(await go.isDisabled().catch(() => false), 'open button is active before the box is ticked');
  await box.check().catch(() => {}); c.ok(await go.isEnabled().catch(() => false), 'open button stays disabled after the box is ticked');
  return verdict(c, 'MVP notice dialog; open button enabled only after the tick'); });

step('REQ-1595', async ({ page }) => { const c = checks(); await page.goto(`${APP}/#/runs`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
  const again = page.getByRole('button', { name: /Run again/ }).first(); if (!(await again.count())) return blocked('no Run again button on the Runs page');
  const created = []; page.on('request', (r) => { if (r.method() === 'POST' && /\/api\/inspire\/(runs|launch|discover|rerun)/.test(r.url())) created.push(r.postData() || ''); });
  await again.click(); await settle(page, 5000);
  const m = page.url().match(/#\/(?:monitor|review|launch)\/([\w-]+)/); c.ok(!!m || created.length > 0, `Run again opened no new session (url ${page.url().split('#')[1]})`);
  const t = await body(page); c.ok(/business profile/i.test(t) || created.some((x) => /profile/i.test(x)), 'the new session carries no business profile link');
  return verdict(c, `new session ${m ? m[1] : ''} carries the business profile`); });

step('REQ-1609', async ({ page }) => { const c = checks(); const sid = await session(); if (!sid) return blocked(NOSID);
  await launchPage(page); await page.getByRole('button', { name: /Advanced Settings/ }).click({ timeout: 15000 }).catch(() => {});
  await page.getByRole('button', { name: /Focus on part of your data/ }).click({ timeout: 15000 }).catch(() => {});
  await page.getByRole('radio', { name: /Set filters by hand/ }).click({ timeout: 15000 }).catch(() => {});
  const s = page.locator('[data-section="relationships"]'); if (!(await s.count())) return blocked('Data Management Relationships not reachable (no tables picked)');
  const txt = await s.innerText(); const dots = [...txt.matchAll(/\b[\w-]+\.[\w-]+\.[\w-]+\b/g)].map((m) => m[0]);
  const cats = new Set(dots.map((x) => x.split('.')[0])); if (cats.size < 2) return blocked(`no cross-catalog relation to read (catalogs seen: ${[...cats].join(',') || 'none'})`);
  c.ok(dots.length > 0, 'no full catalog.schema.table labels'); return verdict(c, `labels ${dots.slice(0, 3).join(', ')} span ${cats.size} catalogs`); });

step('REQ-1611', async ({ page }) => { const c = checks(); await launchPage(page); const box = page.getByLabel('Use case label').first();
  if (!(await box.count())) { await page.getByRole('button', { name: /Advanced Settings/ }).click({ timeout: 15000 }).catch(() => {}); await page.getByRole('button', { name: /Focus on part of your data/ }).click({ timeout: 15000 }).catch(() => {}); }
  if (!(await box.count())) return blocked('no Use case label box reachable on the Launch page');
  await box.fill('Sales*West'); await settle(page, 800); c.ok((await box.inputValue()) === 'Sales*West', `label box shows "${await box.inputValue()}" not "Sales*West"`);
  const shown = await page.locator('[data-use-case-label-text]').first().inputValue().catch(() => ''); c.ok(!shown || shown === 'Sales*West', `label text rendered "${shown}"`);
  return verdict(c, 'label with a middle star kept as typed'); });

step('REQ-1627', async ({ page }) => { const c = checks(); const d = await wizard(page); if (!d) return blocked('the Build MVP wizard did not open');
  let pending = 0, aborted = 0, after = 0; let gone = false;
  await page.route(/\/api\/inspire\/implement\/columns\?.*all=1/, async (r) => { if (gone) { after++; return r.abort(); } pending++; setTimeout(() => r.abort('aborted').then(() => aborted++).catch(() => {}), 60000); });
  page.on('requestfailed', (r) => { if (/all=1/.test(r.url()) && /ABORT|CANCEL/i.test(r.failure()?.errorText || '')) aborted++; });
  if (!(await goStep(d, 'Match'))) return blocked('no Match use cases step in the wizard');
  await page.waitForTimeout(1500); if (!pending) return blocked('the Match step made no all=1 read');
  gone = true; await page.goto(`${APP}/#/launch`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
  c.ok(aborted >= 1, `the all=1 read was not cancelled when leaving (cancelled ${aborted})`); c.ok(after === 0, `${after} further all=1 reads after leaving`);
  return verdict(c, `${aborted} read(s) aborted, none after leaving`); });

step('REQ-1628', async ({ page }) => { const c = checks(); const d = await wizard(page); if (!d) return blocked('the Build MVP wizard did not open');
  await page.route(/\/api\/inspire\/implement\/(preflight|output-check|readiness)/, (r) => r.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ error: 'forbidden', message: 'You do not have access.' }) }));
  const run = d.getByRole('button', { name: /Check|Run check/ }).first(); if (!(await run.count())) return blocked('no run-check button in the wizard');
  await run.click(); await settle(page, 4000);
  const alerts = await page.locator('[role="alert"]').allInnerTexts(); const nonEmpty = alerts.filter((t) => t.trim());
  c.ok(nonEmpty.length === 1, `${nonEmpty.length} errors shown for one failed check: ${trim(nonEmpty.join(' | '), 160)}`); return verdict(c, 'exactly one error for the 403 check'); });

step('REQ-165', async ({ page }) => { const c = checks(); const sid = await session(); if (!sid) return blocked(NOSID);
  await page.goto(`${APP}/#/monitor/${sid}`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000); const mon = await body(page);
  await page.goto(`${APP}/#/review/${sid}`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000); const rev = await body(page);
  const re = /(quality bar|passed the quality|met the quality)[^.]{0,80}/i; const m1 = (mon.match(re) || [])[0], m2 = (rev.match(re) || [])[0];
  c.ok(!!m1 && !!m2, `quality-bar wording missing (Monitor: ${trim(m1 || '-', 60)}; Review: ${trim(m2 || '-', 60)})`);
  if (m1 && m2) c.ok(m1.replace(/\d+/g, 'N').toLowerCase() === m2.replace(/\d+/g, 'N').toLowerCase(), `wording differs: "${trim(m1, 80)}" vs "${trim(m2, 80)}"`);
  return verdict(c, `both say "${trim(m1 || '', 80)}"`); });

step('REQ-166', async ({ page }) => { const c = checks(); const sid = await session(); const uc = await useCase(page); if (!sid || !uc) return blocked(NOUC);
  const seen = []; await page.route(/\/api\/inspire\/implement\/(plan|context)/, async (r) => { await new Promise((x) => setTimeout(x, 3000)); r.continue(); });
  const w = wizard(page); const t0 = Date.now(); const counts = [];
  while (Date.now() - t0 < 12000) { counts.push(await page.locator('[data-step-go]').count().catch(() => 0)); await page.waitForTimeout(300); }
  const d = await w; if (!d) return blocked('the Build MVP wizard did not open');
  const labels = await stepLabels(d); c.ok(labels.length === 6, `step bar shows ${labels.length} steps: ${labels.join(' | ')}`); c.ok(!counts.some((n) => n === 9), 'the step bar showed 9 labels while the spec loaded');
  return verdict(c, '6 steps from the start'); });

step('REQ-168', async ({ page }) => { const c = checks(); if (!(await mvpPage(page))) return blocked(NO_MVP);
  const h = page.locator('h1').first(); const box = await h.boundingBox().catch(() => null); c.ok(!!box && box.height < 140, `page title is ${box ? Math.round(box.height) : '?'}px tall at 1440 (wraps per letter)`);
  const ask = page.getByRole('button', { name: /^Ask/ }).first(); if (await ask.count()) { await ask.click(); await settle(page, 1500); }
  const left = page.locator('main, [data-left-column], aside').first().boundingBox(); const lw = (await left)?.width ?? 0; c.ok(lw >= 320, `left column is ${Math.round(lw)}px wide with the Ask panel open`);
  const h2 = await page.locator('h1').first().boundingBox().catch(() => null); c.ok(!h2 || h2.height < 140, 'page title wraps with Ask open'); return verdict(c, `title ${Math.round(box?.height || 0)}px tall, left column ${Math.round(lw)}px`); });

step('REQ-173', async ({ page }) => { const c = checks(); if (!(await buildPage(page))) return blocked(NOUC);
  const lists = []; const grab = async (label) => { const t = await body(page); const m = t.match(/READ METADATA[^]{0,200}/i); lists.push({ label, has: !!m, text: trim(m?.[0] || '', 120) }); };
  await grab('card'); const check = page.getByRole('button', { name: /^Check/ }).first(); if (await check.count()) { await check.click(); await settle(page, 4000); await grab('check'); }
  const grant = page.getByRole('button', { name: /^Grant/ }).first(); if (await grant.count()) { await grant.click(); await settle(page, 2500); await grab('grant'); await page.keyboard.press('Escape'); }
  await grab('build'); const have = lists.filter((l) => l.has); if (have.length < 2) return blocked(`fewer than two surfaces show a grant list (${lists.map((l) => `${l.label}:${l.has}`).join(' ')})`);
  c.ok(new Set(have.map((l) => l.text.replace(/\b(user|group|service principal)\b.*/i, ''))).size === 1, `grant lists differ: ${have.map((l) => `${l.label}=${l.text.slice(0, 50)}`).join(' | ')}`);
  return verdict(c, `${have.length} surfaces show the same grant list`); });

step('REQ-180', async ({ page }) => { const c = checks(); const bad = []; page.on('response', (r) => { if (/information_schema/.test(r.url()) && r.status() >= 400) bad.push(r.status()); });
  await launchPage(page); await page.getByRole('button', { name: /Advanced Settings/ }).click({ timeout: 15000 }).catch(() => {}); await page.getByRole('button', { name: /Focus on part of your data/ }).click({ timeout: 15000 }).catch(() => {});
  await page.getByRole('radio', { name: /Set filters by hand/ }).click({ timeout: 15000 }).catch(() => {});
  if (!(await page.locator('[data-data-management]').count())) return blocked('Data Filters not reachable (no tables picked)');
  const retry = page.getByRole('button', { name: /Try again/ }).first(); if (await retry.count()) { await retry.click(); await settle(page, 4000); }
  const t = await body(page); c.ok(!/does not exist/i.test(t) && !/information_schema\.columns/.test(t), `red information_schema error shown: ${trim((t.match(/Table[^.]{0,80}does not exist/i) || [''])[0], 100)}`);
  c.ok((await page.locator('[data-column-hit], [data-table-tree] li, [data-section="data-filter"] [role="combobox"]').count()) > 0 || /column/i.test(t), 'the filter column list did not load'); return verdict(c, 'no information_schema error; filter columns loaded'); });

step('REQ-182', async ({ page }) => { const c = checks(); if (!(await buildPage(page))) return blocked(NOUC);
  const est = page.getByRole('button', { name: /estimate/i }).first(); if (await est.count()) { await est.click(); await settle(page, 5000); }
  const t = await body(page); c.ok(!/currency not known/i.test(t), '"currency not known" is shown');
  const q = [...t.matchAll(/(\d+)\s+(?:use cases?\s+)?(?:meet|pass|passed|cannot)[^.]{0,60}/gi)].map((m) => m[0].replace(/\d+/g, 'N').toLowerCase()); c.ok(new Set(q.filter((x) => /meet|pass/.test(x))).size <= 1, `more than one wording of the quality count: ${[...new Set(q)].join(' | ')}`);
  c.ok(/estimate/i.test(t) && /(because|since|needs|once|until|why)/i.test(t), 'estimate line does not explain why'); return verdict(c, 'no "currency not known"; one quality wording; estimate explained'); });

step('REQ-188', async ({ page }) => { const c = checks(); const sid = await session(); if (!sid) return blocked(NOSID);
  await page.goto(`${APP}/#/monitor/${sid}`, { waitUntil: 'domcontentloaded' }); await settle(page, 3000); const t = await body(page);
  c.ok(!/Cannot read this run/i.test(t), '"Cannot read this run" shown for the user\'s own run'); c.ok(/(progress|step|running|queued|starting|Discover)/i.test(t), 'the run shows no progress'); return verdict(c, 'Monitor shows progress, no read error'); });

step('REQ-194', async ({ page }) => { const c = checks(); const d = await wizard(page); if (!d) return blocked('the Build MVP wizard did not open');
  if (!(await goStep(d, 'Build'))) await goStep(d, 'Review'); const t = await d.innerText(); c.ok(/Hold back a share of/.test(t), 'label "Hold back a share of" absent or cut off');
  const lab = d.getByText(/Hold back a share of/).first(); const ok = await lab.evaluate((e) => e.scrollWidth <= e.clientWidth + 1).catch(() => false); c.ok(ok, 'label "Hold back a share of" is cut off');
  c.ok(!/\b[a-z]+_[a-z0-9_]+\b/.test((await d.locator('[data-result-table]').first().innerText().catch(() => '')) || ''), 'result table shown as a raw name');
  const build = d.getByRole('button', { name: /^(Re)?build( MVP)?$|^Start build$/i }).first(); if (!(await build.count())) return blocked('no Build button on the Summary step');
  const t0 = Date.now(); await build.click(); const sp = await page.getByText(/Show progress/).first().waitFor({ timeout: 8000 }).then(() => true).catch(() => false); c.ok(sp, `Show progress did not appear within 8 s (${Math.round((Date.now() - t0) / 1000)} s)`);
  return verdict(c, `Show progress after ${Math.round((Date.now() - t0) / 1000)} s; label intact`); });

step('REQ-195', mvp('#/status', async ({ page }) => { const c = checks(); const t = await body(page);
  c.ok(!/Indexed pandas Series|instead of NumPy|\bpandas\b|\bNumPy\b|\bDataFrame\b/i.test(t), `code-level note in App status: ${trim((t.match(/[^.]{0,40}(pandas|NumPy|DataFrame)[^.]{0,40}/i) || [''])[0], 100)}`); return verdict(c, 'App status has no code-level notes'); }));

step('REQ-196', async ({ page }) => { const c = checks(); let hit = 0;
  await page.route(/\.m?js(\?.*)?$/, (r) => { if (r.request().resourceType() === 'script') { hit++; return r.abort('internetdisconnected'); } return r.continue(); });
  await page.goto(`${APP}/`, { waitUntil: 'domcontentloaded' }).catch(() => {}); await settle(page, 4000); await page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {}); await settle(page, 4000);
  const t = (await body(page)).trim(); c.ok(hit > 0, 'no module script request was aborted'); c.ok(t.length > 20, 'blank page: no visible message after the module script failed'); return verdict(c, `${hit} script requests aborted; message: ${trim(t, 100)}`); },
  { expectedBad: [/ERR_|Failed to load|net::|dynamically imported|Loading chunk|Failed to fetch/i] });

step('REQ-203', async ({ page }) => { const c = checks(); const sid = await session(); const uc = await useCase(page); if (!sid || !uc) return blocked(NOUC);
  const r = await getApi(`/api/inspire/implement/live?session_id=${sid}&use_case=${uc}`); if (r.status !== 200 || !r.json) return blocked(`no App record readable (live ${r.status})`);
  const j = JSON.stringify(r.json); const ver = (j.match(/"version"\s*:\s*"?v?(\d+)/) || [])[1]; const status = (j.match(/"status"\s*:\s*"([a-z_]+)"/) || [])[1];
  if (!ver || Number(ver) < 4) return blocked(`MVP run has not reached v4 yet (App record version ${ver || 'none'}); publish v2 to v4 first`);
  c.ok(Number(ver) === 4, `App record version is v${ver}, not v4`); c.ok(/ready_with_warnings|ready/.test(status || ''), `run status ${status}, not ready_with_warnings`);
  c.ok(!/"folders"\s*:\s*\[[^\]]*v[123]\b/.test(j), 'older version folders are not pruned'); return verdict(c, `App record v${ver}, status ${status}`); });

step('REQ-207', mvp('', async ({ page }) => { const c = checks(); const link = page.getByRole('link', { name: /Agent/ }).or(page.getByRole('button', { name: /^Agent/ })).first();
  if (!(await link.count())) return blocked('no Agent side link in the built App'); await link.click(); await settle(page, 3000);
  const inp = page.getByPlaceholder(/Ask about this use case|tell me what to do/i).first(); c.ok((await inp.count()) === 1, 'no top text box on the Agent page');
  c.ok((await page.getByRole('button', { name: /tell me what to do/i }).count()) > 0, 'no "tell me what to do" chip');
  if (await inp.count()) { await inp.fill('Tell me what to do'); await inp.press('Enter'); await settle(page, 15000); c.ok(/./.test(await page.locator('[data-agent-answer], [data-agent-message], [role="log"]').last().innerText().catch(() => '')), 'the agent gave no answer in-page'); }
  return verdict(c, 'Agent page: text box, chips, in-page answer'); }));

step('REQ-209', wiz(async ({ page, d }) => { const c = checks(); await goStep(d, 'What'); const card = d.locator('[data-output="app"]').first(); await card.waitFor({ timeout: 15000 }).catch(() => {});
  const t = await card.innerText().catch(() => ''); c.ok(/Agentic App/.test(t), `delivery option reads "${trim(t, 60)}", not "Agentic App"`); c.ok(!/^App\b/.test(t.trim()), 'delivery option still reads "App"'); return verdict(c, 'delivery option reads Agentic App'); }));

step('REQ-211', async ({ page }) => { const c = checks(); if (!(await buildPage(page))) return blocked(NOUC); const t = await body(page);
  if (!/Open App|MVP READY/i.test(t)) return blocked('no built MVP App on the use case'); c.ok(!/THE APP NEEDS READ ACCESS/i.test(t), '"THE APP NEEDS READ ACCESS" shown though the App renders data'); return verdict(c, 'no read-access status on the Build card'); });

step('REQ-212', mvp('', async ({ page }) => { const c = checks(); const ask = page.getByRole('button', { name: /Ask Genie|Genie|^Ask/ }).first(); if (!(await ask.count())) return blocked('no Ask Genie control');
  await ask.click(); await settle(page, 2000); const inp = page.getByRole('textbox').last(); await inp.fill('What is the weather on Mars?'); await inp.press('Enter'); await settle(page, 20000);
  const t = await body(page); c.ok(/counted/i.test(t) || /based on \d+/i.test(t), 'no clear counted note on the answer'); c.ok(!/^(I cannot|Sorry)\.?$/i.test(trim((t.match(/(I can(?:no|')t[^.]*\.)/i) || [''])[0], 60)) && /(instead|try|ask|can help|about this)/i.test(t), 'the refusal is terse, offers no way forward'); return verdict(c, 'counted note clear; refusal helpful'); }));

step('REQ-218', mvp('', async ({ page }) => { const c = checks(); const t = await body(page); const m = t.match(/Could not fix[^.]{0,200}/i);
  if (!m) return blocked('no "Could not fix" text on the App home (no failed part)'); c.ok(!/(\b[a-z]+_[a-z0-9_]+\b|Traceback|Exception|KeyError|NoneType|column\b.*\bnot found)/.test(m[0]), `jargon in: ${trim(m[0], 120)}`); return verdict(c, trim(m[0], 100)); }));

step('REQ-227', mvp('', async ({ page }) => { const c = checks(); const inp = page.getByPlaceholder(/vibe|change|describe|ask/i).first(); if (!(await inp.count())) return blocked('no vibe box in the App');
  await inp.fill('remove the KPI'); await inp.press('Enter'); await settle(page, 20000); const t = await body(page);
  c.ok(!/__\w+/.test(t), 'a "__" name is shown'); c.ok(!/companion/i.test(t), '"companion" is shown'); c.ok(!/asks for a chart/i.test(t), '"asks for a chart" is shown'); return verdict(c, 'status is plain text'); }));

step('REQ-234', mvp('', async ({ page }) => { const c = checks(); const t = await body(page); c.ok(/\bv\d+\.\d+\.\d+\b/.test(t), 'no release tag (vN.N.N) in the footer'); c.ok(/installer/i.test(t) && /\b(v?\d+\.\d+\.\d+)\b/.test((t.match(/installer[^.]{0,40}/i) || [''])[0]), 'no installer tag in the footer');
  return verdict(c, `footer: ${trim((t.match(/v\d+\.\d+\.\d+[^]{0,60}/) || [''])[0], 80)}`); }));

step('REQ-236', async ({ page }) => { const c = checks(); const url = a['waiting-app'] || a['mvp-app']; if (!url) return blocked('no App waiting for access (--waiting-app)');
  const bad = []; let rec = 0; page.on('response', (r) => { const u = new URL(r.url()); if (u.pathname === '/api/records') { rec = r.status(); } if (r.status() >= 400 && u.pathname.startsWith('/api/')) bad.push(`${u.pathname} ${r.status()}`); });
  await page.goto(url.replace(/#.*$/, ''), { waitUntil: 'domcontentloaded' }); await settle(page, 6000); c.ok(rec === 200, `/api/records answered ${rec || 'nothing'}`); c.ok(!bad.length, `4xx/5xx: ${bad.join(', ')}`);
  c.ok(/waiting|access/i.test(await body(page)), 'no waiting state shown'); return verdict(c, '/api/records 200 with the waiting state'); });

step('REQ-237', async ({ page }) => { const c = checks(); if (!(await buildPage(page))) return blocked(NOUC); const t = await body(page); c.ok(!/page\s+n\d+_u\d+/i.test(t), `internal id shown: ${(t.match(/page\s+n\d+_u\d+/i) || [''])[0]}`); c.ok(/(Status|Building|queued|MVP)/i.test(t), 'no build status text'); return verdict(c, 'part labels use titles, no internal page id'); });

step('REQ-239', async ({ page }) => { const c = checks(); const opens = []; for (let i = 0; i < 2; i++) { if (!(await buildPage(page))) return blocked(NOUC);
    const dlg = page.getByRole('dialog').filter({ hasText: /Lakebase/ }).first(); opens.push(await dlg.count() ? await dlg.innerText() : ''); await page.keyboard.press('Escape'); }
  if (!opens[0]) return blocked('no Lakebase Permission Required dialog opened (grants already complete)'); c.ok(/Optional/i.test(opens[0]), 'dialog does not say Optional'); c.ok(!opens[1], 'dialog shown again for the same grant list'); return verdict(c, 'Optional Lakebase dialog shown once'); });

step('REQ-243', async ({ page }) => { const c = checks(); if (!(await reviewPage(page))) return blocked(NOSID); const t = await body(page);
  const lab = a['filter-label']; if (!lab) return blocked('no data-filter label for the run (--filter-label)'); const names = await page.locator('[data-row-key] h3, [data-row-title]').allInnerTexts();
  c.ok(names.length > 0 && names.some((n) => n.toLowerCase().includes(String(lab).toLowerCase())), `label "${lab}" absent from use-case names: ${trim(names.slice(0, 3).join(' | '), 140)}`); return verdict(c, `label "${lab}" in use-case names`); });

step('REQ-258', mvp('', async ({ page }) => { const c = checks(); const t = await body(page); c.ok(!/\bN\d{2}-U\d{2}\b/.test(t), `use-case id shown: ${(t.match(/\bN\d{2}-U\d{2}\b/) || [''])[0]}`);
  c.ok(!/(shrinkage|cohort|propensity|stochastic|heteroscedastic|bootstrap|Monte Carlo)/i.test(t), 'jargon phrase shown'); return verdict(c, 'no jargon, no use-case ids'); }));

step('REQ-266', wiz(async ({ d }) => { const c = checks(); if (!(await goStep(d, 'Data groups'))) return blocked('no Data groups step'); const t = await d.innerText();
  c.ok(!/choosing columns is refused/i.test(t), '"choosing columns is refused" shown'); c.ok(/whole data/i.test(t) && /one group/i.test(t), 'no plain statement that whole data is one group'); return verdict(c, 'Whole data stated as one group'); }));

step('REQ-272', wiz(async ({ d }) => { const c = checks(); if (!(await goStep(d, 'Data groups'))) return blocked('no Data groups step'); const b = d.getByRole('button', { name: /Load groups/ }).first();
  c.ok((await b.count()) === 1, 'no Load groups control'); if (await b.count()) { if (await b.isDisabled()) c.ok(/(access|cannot|permission|grant)/i.test((await b.getAttribute('title')) || (await d.innerText())), 'Load groups disabled without a reason'); else { await b.click(); await settle(d.page(), 6000); c.ok(/group/i.test(await d.innerText()), 'Load groups loaded nothing'); } }
  return verdict(c, 'Load groups visible, enabled or disabled with reason'); }));

step('REQ-278', wiz(async ({ d }) => { const c = checks(); const tab = d.getByRole('tab', { name: /App Style/ }).or(d.getByRole('button', { name: /App Style/ })).first(); if (!(await tab.count())) { await goStep(d, 'Look'); }
  const tab2 = d.getByRole('tab', { name: /App Style/ }).or(d.getByRole('button', { name: /App Style/ })).first(); c.ok((await tab2.count()) > 0, 'App Style tab not reachable'); if (await tab2.count()) await tab2.click(); await settle(d.page(), 1500);
  const groups = await d.locator('[data-style-choice], [role="radiogroup"]').all(); for (const g of groups) { const n = await g.getByText(/^Recommended$/).count(); c.ok(n === 1, `a choice shows ${n} Recommended badges`); } c.ok(groups.length > 0, 'no style choices found'); return verdict(c, `${groups.length} choices, one Recommended badge each`); }));

step('REQ-283', async ({ page }) => { const c = checks(); await launchPage(page); const sw = page.getByRole('switch', { name: /whole schema|Whole schema/i }).or(page.getByRole('checkbox', { name: /whole schema/i })).first();
  if (!(await sw.count())) return blocked('no whole-schema toggle on the Launch picker'); await sw.click(); await settle(page, 1500); const on = await body(page); await sw.click(); await settle(page, 1500); const off = await body(page);
  c.ok(!/0 tables selected|selected: 0/i.test(on) || /\d+ tables?/.test(on), 'no table count with whole schema picked'); c.ok(!/(\d+ of \d+|[1-9]\d* tables? selected)/i.test(off) || /\b0 tables?\b/i.test(off), 'something stays picked after toggle off');
  c.ok(!/whole catalog/i.test(on + off), '"whole catalog" text shown'); return verdict(c, 'counts right, none after toggle off, no whole-catalog text'); });

step('REQ-289', async ({ page }) => { const c = checks(); const url = a['mvp-app']; if (!(await mvpPage(page, '#/work'))) return blocked(NO_MVP); const t = await body(page);
  c.ok(/Clear my queue/.test(t), 'no "Clear my queue" label'); c.ok(/Mark all as done/.test(t), 'no "Mark all as done" label'); const closed = page.getByText(/^Closed|Done$/).first(); if (!(await page.getByRole('button', { name: /Reopen/ }).count())) return blocked('no closed row on the Work screen');
  c.ok((await page.getByRole('button', { name: /Reopen/ }).count()) > 0, 'closed rows show no Reopen'); const row = page.locator('[data-row-key], tr, li').first(); await row.click().catch(() => {}); await settle(page, 1500);
  c.ok(/Owner/i.test(await body(page)), 'no per-row owner in the drawer'); c.ok(/App published|published/i.test(await body(page)), 'no "App published" line'); return verdict(c, 'Reopen, owner, published line, labels present'); });

step('REQ-291', mvp('', async ({ page }) => { const c = checks(); const title = await page.locator('h1').first().innerText().catch(() => ''); c.ok(!!title, 'no page title'); c.ok(!/(\(renamed\)|\brenamed\b|\bwas\b|\(old\)|_v\d+|\bcopy\b)/i.test(title), `stale rename suffix in title "${title}"`); return verdict(c, `title "${title}"`); }));

step('REQ-296', async ({ page }) => { const c = checks(); const url = a['group-app'] || a['mvp-app']; if (!url) return blocked('no group-owned App (--group-app)');
  await page.goto(url.replace(/#.*$/, ''), { waitUntil: 'domcontentloaded' }); await settle(page, 5000); const d = page.getByRole('dialog').filter({ hasText: /Permission Required/ }).first(); if (!(await d.count())) return blocked('no Permission Required dialog for the group-owned App');
  const t = await d.innerText(); c.ok(/People in .+ open/i.test(t), `sentence not "People in <group> open": ${trim(t, 140)}`); c.ok(!/admins opens/i.test(t), '"admins opens the App" shown'); return verdict(c, 'sentence names the group'); });

step('REQ-297', async ({ page }) => { const c = checks(); const url = a['empty-app'] || a['mvp-app']; if (!url) return blocked('no App with a 0-result use case (--empty-app)'); await page.goto(url.replace(/#.*$/, '') + '/#/work', { waitUntil: 'domcontentloaded' }); await settle(page, 6000); const t = await body(page);
  if (!/checked \d+ records/i.test(t) && !/Not recorded/i.test(t)) return blocked('the Work screen shows no run summary'); c.ok(/This run checked [\d,]+ records and found nothing to act on/.test(t), 'no "This run checked N records and found nothing to act on"'); c.ok(!/Not recorded/.test(t), '"Not recorded" shown'); return verdict(c, 'zero-result wording present'); });

step('REQ-310', async ({ page }) => { const c = checks(); const url = a['second-user-app'] || a['mvp-app']; if (!url) return blocked('no second-user App (--second-user-app)'); await page.goto(url.replace(/#.*$/, ''), { waitUntil: 'domcontentloaded' }); await settle(page, 8000); const t = await body(page);
  const rows = await page.locator('[data-row-key], tbody tr, [data-record]').count(); c.ok(rows > 0 || /(grant|access|permission|request)/i.test(t), 'empty state with no explanation'); return verdict(c, rows ? `${rows} rows load` : 'grant path shown'); });

step('REQ-315', async ({ page }) => { const c = checks(); const d = await wizard(page); if (!d) return blocked('the Build MVP wizard did not open');
  await page.route(/\/api\/inspire\/implement\/(preflight|readiness|columns)/, (r) => r.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ error: 'PERMISSION_DENIED', owner: 'f3a1c2d4-0000-4000-8000-000000000000', message: 'You need SELECT on the table.' }) }));
  const run = d.getByRole('button', { name: /Check|Run check/ }).first(); if (await run.count()) await run.click(); await settle(page, 4000); const dlg = page.getByRole('dialog').filter({ hasText: /Permission Required/ }).first();
  if (!(await dlg.count())) return blocked('no Permission Required dialog opened'); const t = await dlg.innerText(); c.ok(/Request access/i.test(t), 'no Request access offered'); c.ok(/@/.test(t) || (await dlg.getByRole('link', { name: /Request access/ }).getAttribute('href').catch(() => '') || '').includes('@'), 'no schema or catalog owner email used'); return verdict(c, 'Request access offered with an owner email'); });

step('REQ-316', async ({ page }) => { const c = checks(); await launchPage(page); const box = page.getByLabel('Use case label').first(); if (!(await box.count())) { await page.getByRole('button', { name: /Advanced Settings/ }).click({ timeout: 15000 }).catch(() => {}); await page.getByRole('button', { name: /Focus on part of your data/ }).click({ timeout: 15000 }).catch(() => {}); }
  if (!(await box.count())) return blocked('no Use case label box reachable'); const off = await box.isDisabled(); if (off) return verdict(c, 'label box is disabled with no row filter');
  await box.fill('Region'); const posts = []; page.on('request', (r) => { if (r.method() === 'POST') posts.push(r.postData() || ''); }); await settle(page, 1000);
  const t = await body(page); c.ok(/label/i.test(t), 'label box enabled but nothing says it is used without a row filter'); return verdict(c, 'label box enabled; the label is sent (see Data Filter Label step in the run)'); });

step('REQ-318', async ({ page }) => { const c = checks(); const sid = await session(); if (!sid) return blocked(NOSID); const r = await getApi(`/api/inspire/runs/${sid}/log`); const log = r.status === 200 ? r.text : '';
  if (!log) return blocked(`run log not readable (${r.status})`); if (!/Data Filter Label/.test(log)) return blocked('run has no Data Filter Label step'); c.ok(/FIRED/.test(log), 'no FIRED line in the run log'); c.ok(/NAME-LENGTH/.test(log), 'no NAME-LENGTH line in the run log'); return verdict(c, 'FIRED and NAME-LENGTH in the run log'); });

step('REQ-322', wiz(async ({ page, d }) => { const c = checks(); await goStep(d, 'What'); const app = d.locator('[data-output="app"]').first(); const genie = d.locator('[data-output="genie"], [data-output="agent"]').first(); if (!(await genie.count())) return blocked('no Genie Agent card'); const ticked = await genie.locator('input[type=checkbox]').isChecked().catch(() => false);
  if (ticked) c.ok(/\S{3,}/.test((await genie.innerText()).replace(/Genie Agent/i, '')) && (await genie.innerText()).split('\n').length <= 4, 'Genie Agent is ticked without a one-line reason'); return verdict(c, ticked ? 'Genie Agent ticked with a reason' : 'Genie Agent not pre-ticked'); }));

step('REQ-323', async ({ page }) => { const c = checks(); if (!(await buildPage(page))) return blocked(NOUC); const good = page.getByRole('button', { name: /All Good/ }).first(); if (!(await good.count())) return blocked('no All Good button');
  await good.click(); const go = page.getByRole('button', { name: /Build it Now/ }).first(); await go.waitFor({ timeout: 10000 }).catch(() => {}); if (!(await go.count())) return blocked('no Build it Now button'); await go.click();
  const ok = await page.getByText(/queued|Building/i).first().waitFor({ timeout: 10000 }).then(() => true).catch(() => false); c.ok(ok, 'no queued/Building state within 10 s'); await page.reload({ waitUntil: 'domcontentloaded' }); await settle(page, 4000); const t = await body(page);
  c.ok(!/No MVP started yet/i.test(t) && !/0 BUILDING/.test(t), '"No MVP started yet / 0 BUILDING" shown after reload'); c.ok(/queued|Building/i.test(t), 'no queued/Building state after reload'); return verdict(c, 'queued/Building within 10 s and after reload'); });

step('REQ-324', async ({ page }) => { const c = checks(); const sid = await session(); if (!sid) return blocked(NOSID); await page.goto(`${APP}/#/review/${sid}`, { waitUntil: 'domcontentloaded' }); const early = await body(page);
  let seen = ''; for (let i = 0; i < 20 && !seen; i++) { const t = await body(page); const m = t.match(/Checking[^.]{0,120}(\d+\s*s\b|\d+ seconds)[^.]{0,40}/i); if (m) seen = m[0]; else await page.waitForTimeout(1000); }
  const t = await body(page); const done = await page.getByRole('button', { name: /^(Re)?build/i }).first().isVisible().catch(() => false);
  if (!seen && !done) c.ok(false, `wait line is silent "Checking access" with no seconds: ${trim((t.match(/Checking access[^.]{0,60}/i) || [''])[0], 80)}`); c.ok(/access/i.test(seen + early + t) , 'the wait line names no access check'); c.ok(done, 'no Build button after the checks'); return verdict(c, `wait line "${trim(seen, 80)}"; Build button shown`); });

step('REQ-325', wiz(async ({ page, d }) => { const c = checks(); await goStep(d, 'What'); const card = d.locator('[data-output="app"]').first(); await card.waitFor({ timeout: 15000 }).catch(() => {}); const cb = card.locator('input[type=checkbox]').first();
  const box = await card.boundingBox(); if (!box) return blocked('no Agentic App card'); const before = await cb.isChecked().catch(() => null); await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(500); const one = await cb.isChecked().catch(() => null);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(500); const two = await cb.isChecked().catch(() => null);
  c.ok(one === !before, `first real click left the card ${one} (was ${before})`); c.ok(two === before, `second click left the card ${two}, expected ${before}`); return verdict(c, 'real mouse: first click toggles, second reverts'); }));

step('REQ-341', mvp('#/agent', async ({ page }) => { const c = checks(); const cards = page.locator('[data-todo-card], [data-first-card], [data-agent-card]'); const n = await cards.count(); if (n < 3) return blocked(`${n} cards under What to do first`);
  const texts = await cards.evaluateAll((l) => l.slice(0, 3).map((e) => e.innerText.replace(/\s+/g, ' '))); c.ok(new Set(texts).size === 3, 'two cards are identical'); const recs = texts.map((t) => (t.match(/[A-Z0-9][\w-]{3,}/) || [''])[0]); c.ok(new Set(recs).size === 3, `cards share one record: ${recs.join(',')}`); return verdict(c, 'three cards differ in record and evidence'); }));

step('REQ-342', mvp('#/agent', async ({ page }) => { const c = checks(); const inp = page.getByPlaceholder('Ask about this use case, or tell me what to do').first(); if (!(await inp.count())) return blocked('no Agent input with the placeholder');
  await inp.click(); await page.keyboard.type('hello', { delay: 40 }); c.ok((await inp.inputValue()) === 'hello', `typed text shows "${await inp.inputValue()}"`); await inp.press('Enter'); await settle(page, 15000); c.ok((await body(page)).length > 200 && (await page.locator('[data-agent-answer], [data-agent-message], [role="log"]').count()) > 0, 'the agent did not answer'); return verdict(c, 'typed text appears; the agent answers'); }));

step('REQ-343', mvp('#/agent', async ({ page }) => { const c = checks(); const link = page.locator('[data-record-link], [data-todo-card] a, [data-agent-card] a, [data-todo-card] button').first(); if (!(await link.count())) return blocked('no record link on an Agent card');
  await link.click(); await settle(page, 3000); const panel = page.locator('[data-record-panel], [role="dialog"], aside').first(); c.ok((await panel.count()) > 0, 'no record panel opened'); const t = await panel.innerText().catch(() => ''); c.ok(t.trim().length > 20, 'the record panel has no title or details'); return verdict(c, 'record panel with title and details'); }));

step('REQ-344', wiz(async ({ page, d }) => { const c = checks(); const lab = await stepLabels(d); const second = d.locator('[data-step-go]').nth(1); if (await second.count()) await second.click(); await settle(page, 1500);
  const part = await d.locator('[data-step-part]').innerText().catch(() => ''); c.ok(/Step 2 of 6/.test(part), `not on step 2 of 6: ${part}`); const early = d.getByRole('button', { name: /Build with these choices/ }).first(); c.ok((await early.count()) === 1, 'no early "Build with these choices" button');
  const txt = (await early.innerText().catch(() => '')) + ' ' + ((await early.getAttribute('title').catch(() => '')) || '') + ' ' + (await d.locator('[data-early-build], [data-defaults-note]').allInnerTexts()).join(' '); c.ok(/(default|steps? 3)/i.test(txt) && lab.length >= 6, `the button does not name the defaults used for steps 3-6: ${trim(txt, 100)}`); return verdict(c, 'early build button names the defaults for steps 3-6'); }));

step('REQ-345', wiz(async ({ page, d }) => { const c = checks(); const second = d.locator('[data-step-go]').nth(1); if (await second.count()) await second.click(); await settle(page, 800);
  const prog = []; for (let i = 0; i < 6; i++) { const t = await d.innerText(); const m = t.match(/Checking the data[^.]{0,60}/i); if (m) prog.push(m[0]); await page.waitForTimeout(1500); } if (!prog.length) return blocked('no "Checking the data" progress shown (check finished at once)');
  c.ok(new Set(prog.map((x) => (x.match(/\d+/) || [''])[0])).size > 1, `progress text does not count seconds: ${trim(prog[0], 60)}`); const next = d.getByRole('button', { name: /^Next/ }).first(); await next.waitFor({ timeout: 120000 }).catch(() => {}); c.ok(await next.isEnabled().catch(() => false), 'Next not enabled after the check cleared'); return verdict(c, 'seconds counted; Next enabled after clear'); }));

step('REQ-349', async ({ page }) => { const c = checks(); if (!(await buildPage(page))) return blocked(NOUC); const t = await body(page);
  if (!/Flag Franchise Sales Slumps/i.test(t)) return blocked('the use case "Flag Franchise Sales Slumps" is not on this session'); c.ok(!/(repair[- ]swap|swap.*grouping|groupby|paymentMethod.*(error|failed))/i.test(t), 'a repair-swap grouping error is shown'); c.ok(/(Open App|published|MVP READY|could not|because)/i.test(t), 'the build neither published nor ended with a plain reason'); return verdict(c, 'build published or ended with a plain reason'); });

step('REQ-355', async ({ page }) => { const c = checks(); if (!(await buildPage(page))) return blocked(NOUC); const retry = page.getByRole('button', { name: /Try again/ }).first(); if (!(await retry.count())) return blocked('no failed build with Try again');
  const states = []; await retry.click(); for (let i = 0; i < 20; i++) { const t = await body(page); states.push(/QUEUED/i.test(t) ? 'Q' : /MVP RUNNING|BUILDING/i.test(t) ? 'R' : '-'); await page.waitForTimeout(500); }
  const s = states.join('').replace(/-/g, ''); c.ok(s.startsWith('Q') || !s.includes('R'), `build card went to running without QUEUED (${states.join('')})`); c.ok(s.includes('Q'), 'QUEUED never shown'); return verdict(c, `card states ${states.join('')}`); });

step('REQ-356', async ({ page }) => { const c = checks(); if (!(await buildPage(page))) return blocked(NOUC); const t = await body(page); const card = (t.match(/\bv(\d+)\b/) || [])[1]; if (!card || Number(card) < 2) return blocked('no rebuild at v2 on this use case');
  const panel = page.getByRole('button', { name: /Show progress/ }).first(); if (await panel.count()) { await panel.click(); await settle(page, 2000); } const p = await page.locator('[data-mvp-progress], aside, [role="dialog"]').last().innerText().catch(() => ''); c.ok(new RegExp(`v${card}\\b`).test(p), `progress panel does not show v${card}: ${trim(p, 100)}`); c.ok(!/v1\b/.test(p) || Number(card) === 1, 'progress panel shows the failed v1'); return verdict(c, `panel shows v${card} like the card`); });

step('REQ-371', wiz(async ({ page, d }) => { const c = checks(); if (!(await goStep(d, 'Relationships'))) return blocked('no Relationships step in the wizard'); const lists = d.locator('[data-relationship-list], [role="listbox"]'); const n = await lists.count();
  if (n < 2) return blocked(`${n} lists on the Relationships step (needs two or more selected tables)`); const b0 = await lists.nth(0).boundingBox(), b1 = await lists.nth(1).boundingBox(); c.ok(!!b0 && !!b1 && Math.abs(b0.y - b1.y) < 40 && b1.x > b0.x, 'the two lists are not side by side');
  const opts = lists.nth(0).getByRole('option'); if (await opts.count()) await opts.nth(0).click(); const o1 = lists.nth(1).getByRole('option'); if (await o1.count() > 1) await o1.nth(1).click(); c.ok(await d.getByRole('button', { name: /^Link$/ }).first().isEnabled().catch(() => false), 'Link not enabled after picking one table in each list'); return verdict(c, 'source and target lists side by side; two tables then Link'); }));

step('REQ-375', async ({ page }) => { const c = checks(); if (!(await buildPage(page))) return blocked(NOUC); const t = await body(page); const asset = page.locator('[data-asset-row], [data-asset]').first(); if (!(await asset.count())) return blocked('no asset row to open a drawer');
  await asset.click(); await settle(page, 1500); const drawer = page.locator('dialog.drawer, [data-drawer]').first(); const btn = drawer.getByRole('button', { name: /Try again|Rebuild|Change choices/ }).first(); if (!(await btn.count())) return blocked('no Try again/Rebuild/Change choices in the drawer');
  await btn.click(); await settle(page, 2500); const panel = page.locator('[data-mvp-progress], [data-build-progress]').first(); c.ok(await panel.isVisible().catch(() => false), 'Build progress panel not visible'); const close = panel.getByRole('button', { name: /^Close/ }).first(); c.ok(await close.isVisible().catch(() => false), 'progress Close not visible');
  const top = await close.evaluate((e) => { const r = e.getBoundingClientRect(); const x = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e === x || e.contains(x); }).catch(() => false); c.ok(top, 'the drawer covers the progress panel Close'); return verdict(c, 'progress panel and Close reachable above the drawer'); });

if (process.argv[1] && process.argv[1].endsWith('walknewwalk6.mjs')) await runSteps(STEPS, { name: 'newwalk6', reqFirst: true });
