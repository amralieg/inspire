import { a, APP, checks, settle, trim, blocked, verdict, appGet, session, reviewPage, useCase, mvpUrl, NO_MVP, mvpPage, runSteps } from './batchlib.mjs';
import { openBuild } from './walkrows.mjs';
import { openFeatures } from './rowwalk.mjs';
import { texts, appears, until, ignoreEvents, askGenie, plainWordsProblems, QUALITY_COUNT, WORKING_STATUS, INTERNAL_PAGE_ID, RELEASE_TAG, OFF_TOPIC_LEAD, clean } from './nw6libB.mjs';
import { UC_SELECT, rowOfUc } from './walkpick.mjs';
import { checkLoadGroups, checkWholeSchemaPick, checkWorkScreen, secondUserPage, checkGrantPath, NO_USER2, checkLabelBox, runLog, checkLabelRun, NO_LABEL_RUN, firedOf, openAccessWait, checkAccessWait, checkRecordLink } from './nw6libC.mjs';
import { mvpNoticeVerdict, pageJson, profileCarried, openDataManagement, relationshipLabels, fullNameProblem, openStartWizardData, tickAndRead, refusedTable, NO_REFUSED, pageGrants, grantsOf, grantPlanProblem, askLayout } from './nw6libA.mjs';
import { plural } from '../../frontend/src/lib/plural.js';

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
  const open = page.getByRole('button', { name: /Open MVP/ }).first();
  if (!(await open.count())) return blocked('no Open MVP control on a built use case (no MVP built)');
  await open.click(); const d = page.locator('[data-mvp-agreement]').first(); await d.waitFor({ timeout: 15000 }).catch(() => {});
  const t = await d.innerText().catch(() => ''); const txt = await d.locator('[data-mvp-text]').innerText().catch(() => '');
  c.ok(/not for production use/i.test(txt) && /MVP/.test(t), `dialog text lacks the MVP not-for-production notice: ${trim(t, 120)}`);
  const go = d.locator('[data-mvp-open]'); const box = d.locator('[data-mvp-ack]');
  c.ok((await box.count()) === 1 && (await go.count()) === 1, 'no tick box or open button in the dialog'); c.ok(await go.isDisabled().catch(() => false), 'open button is active before the box is ticked');
  await box.check().catch(() => {}); c.ok(await go.isEnabled().catch(() => false), 'open button stays disabled after the box is ticked');
  await box.uncheck().catch(() => {}); c.ok(await go.isDisabled().catch(() => false), 'open button stays active after the box is unticked');
  await d.getByRole('button', { name: /^Cancel$/ }).click().catch(() => {});
  if (!(await mvpPage(page))) return blocked(NO_MVP);
  const r = await mvpNoticeVerdict(page, t, () => mvpPage(page)); c.ok(r.ok, r.evidence);
  return verdict(c, `MVP notice dialog gated by the tick; ${r.evidence}`); });

step('REQ-1595', async ({ page }) => { const c = checks(); await page.goto(`${APP}/#/runs`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
  const d = (await pageJson(page, '/api/defaults')).json || {}; const q = `inspire_database=${encodeURIComponent(d.inspireDatabase || '')}&warehouse_id=${encodeURIComponent(d.warehouseId || '')}`;
  const list = async () => (await pageJson(page, `/api/inspire/sessions?${q}`)).json?.sessions || [];
  const before = await list(); const runs = (await pageJson(page, `/api/inspire/runplans?${q}`)).json?.runs || [];
  const run = runs.find((r) => r.status === 'failed' && before.some((s) => String(s.session_id) === String(r.session_id) && s.profile_id));
  if (!run) return blocked('no failed run whose session has a business profile link');
  const again = page.locator(`[data-run-row="${run.plan_id}"]`).getByRole('button', { name: /Run again/ }).first(); if (!(await again.count())) return blocked(`no Run again button on the Runs page row of plan ${run.plan_id}`);
  await again.click(); await settle(page, 6000);
  const got = profileCarried(before, await list(), run.session_id); if (got.blocked) return blocked(got.blocked);
  c.ok(!got.problem, got.problem); return verdict(c, `new session ${(got.sessions || []).join(',')} carries profile ${got.profile}`); });

step('REQ-1609', async ({ page }) => { const c = checks(); const sid = await session(); if (!sid) return blocked(NOSID);
  if (!(await openDataManagement(page)) || !(await page.locator('[data-section="relationships"]').count())) return blocked('Data Management Relationships not reachable');
  const rows = await relationshipLabels(page); if (!rows.length) return blocked('Relationships lists no picked tables');
  const got = fullNameProblem(rows); if (got.blocked) return blocked(got.blocked);
  c.ok(!got.problem, got.problem); return verdict(c, `${got.n} table labels are full catalog.schema.table across ${got.cats} catalogs`); });

step('REQ-1611', async ({ page }) => { const c = checks(); await launchPage(page); await page.locator('[data-launch-advanced-toggle]').click({ timeout: 15000 }).catch(() => {});
  await page.locator('[data-testid="launch-use-case-label"] button[aria-expanded]').first().click({ timeout: 15000 }).catch(() => {});
  const box = page.locator('[data-use-case-label-text]').first(); if (!(await box.count())) return blocked('no Use case label box reachable on the Launch page');
  await box.fill('Sales*West'); await box.blur(); await settle(page, 800);
  const typed = await box.inputValue(); c.ok(typed === 'Sales*West', `label box shows "${typed}" not "Sales*West"`);
  const summary = page.locator('[data-label-summary]').first(); c.ok((await summary.count()) === 1, 'no rendered label summary on the use case label row');
  const shown = (await summary.innerText().catch(() => '')).trim(); c.ok(shown === 'Sales*West', `label rendered "${shown}" not "Sales*West"`);
  return verdict(c, 'label with a middle star rendered as typed'); });

step('REQ-1627', async ({ page }) => { const c = checks(); const d = await wizard(page); if (!d) return blocked('the Build MVP wizard did not open');
  let pending = 0, aborted = 0, after = 0; let gone = false;
  await page.route(/\/api\/inspire\/implement\/columns\?.*all=1/, async (r) => { if (gone) { after++; return r.abort(); } pending++; setTimeout(() => r.abort('aborted').then(() => aborted++).catch(() => {}), 60000); });
  page.on('requestfailed', (r) => { if (/all=1/.test(r.url()) && /ABORT|CANCEL/i.test(r.failure()?.errorText || '')) aborted++; });
  if (!(await goStep(d, 'Match'))) return blocked('no Match use cases step in the wizard');
  await page.waitForTimeout(1500); if (!pending) return blocked('the Match step made no all=1 read');
  gone = true; await page.goto(`${APP}/#/launch`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
  c.ok(aborted >= 1, `the all=1 read was not cancelled when leaving (cancelled ${aborted})`); c.ok(after === 0, `${after} further all=1 reads after leaving`);
  return verdict(c, `${plural(aborted, "read")} aborted, none after leaving`); });

step('REQ-1628', async ({ page }) => { const c = checks(); const t = refusedTable(a); if (!t) return blocked(NO_REFUSED);
  try { await openStartWizardData(page, t); } catch (e) { return blocked(`the Start wizard Data step did not open: ${trim(e.message, 120)}`); }
  const seen = await tickAndRead(page, t);
  const dialogs = await page.locator('[data-permission-dialog]').count(); const lines = await page.locator('[data-wiz-check]').allInnerTexts(); const alerts = (await page.locator('[role="alert"]:not([data-permission-dialog] *)').allInnerTexts()).filter((x) => x.trim());
  c.ok(seen.length === 1, `the run check was refused ${seen.length} times, not once`); c.ok(dialogs === 1, `${dialogs} Permission Required dialogs raised for one refused check`);
  c.ok(!lines.length && !alerts.length, `a second error is shown beside the dialog: ${trim([...lines, ...alerts].join(' | '), 160)}`);
  return verdict(c, 'one refusal, one Permission Required dialog, no second error'); }, { expectedBad: ['403 POST /api/run/check'] });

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
  const ask = page.locator('[data-ask]').first().or(page.locator('[data-mode="genie"]').first()).first(); if (!(await ask.count())) return blocked('no Ask control in the built App');
  await ask.click(); await settle(page, 1500); const m = await askLayout(page); if (!m) return blocked('the built App page has no title (h1) to measure');
  c.ok(m.width >= 260, `page title is ${m.width}px wide with Ask open at 1440`); c.ok(m.lines <= 2, `page title wraps to ${m.lines} lines with Ask open`);
  c.ok(m.left >= 320, `left column is ${m.left}px wide beside the Ask panel`); return verdict(c, `title ${m.width}px wide on ${plural(m.lines, "line")}, left column ${m.left}px${m.side ? ' beside the Ask panel' : ' (Ask opens full width)'}`); });

step('REQ-173', async ({ page }) => { const c = checks(); if (!(await buildPage(page))) return blocked(NOUC);
  const surfaces = []; const grab = async (name, scope) => surfaces.push({ name, keys: grantsOf(await pageGrants(page, scope)) });
  const press = async (sel) => { const b = page.locator(sel).first(); if (!(await b.count())) return false; await b.click(); await settle(page, 3000); return true; };
  const asset = page.locator('[data-asset-facts="app"]'); if (!(await asset.count())) return blocked('App Details (the app tile facts) not shown on the Build page');
  if (!(await press('[data-app-reads-primary="copy"]'))) return blocked('no See the grant primary action on the App read access card (nothing left to grant, or Grant access would run real GRANTs)');
  await grab('grant', '[data-permission-dialog] [data-permission-statements]'); await page.keyboard.press('Escape'); await grab('app-details', '[data-asset-facts="app"]'); await grab('card', '[data-app-read]');
  if (!(await press('[data-app-reads-choice="check"]'))) return blocked('no Check again action on the App read access card'); await grab('check', '[data-app-read], [data-permission-dialog] [data-permission-statements]');
  const d = await wizard(page); if (!d) return blocked('the Build wizard did not open'); await grab('build', '[role=dialog] ul[aria-label^="Grant"]');
  const got = grantPlanProblem(surfaces); if (got.blocked) return blocked(got.blocked);
  c.ok(!got.problem, got.problem); return verdict(c, `${surfaces.length} surfaces show one grant list (${trim(got.plan, 80)}); principals ${got.who}`); });

step('REQ-180', async ({ page }) => { const c = checks(); const bad = []; page.on('response', (r) => { if (/\/api\/data-management\/columns/.test(r.url()) && r.status() >= 400) bad.push(r.status()); });
  if (!(await openDataManagement(page)) || !(await page.locator('[data-column-search]').count())) return blocked('Data Filters column search not reachable (no tables picked)');
  const box = page.locator('[data-column-search]'); await box.getByLabel('Search column names').fill('*a'); await settle(page, 3000);
  const retry = box.getByRole('button', { name: /^Try again$/ }).first(); if (await retry.count()) { await retry.click(); await settle(page, 4000); }
  const t = await box.innerText(); c.ok(!/does not exist/i.test(t) && !/information_schema/i.test(t), `red information_schema error shown: ${trim((t.match(/[^.]{0,60}(does not exist|information_schema)[^.]{0,60}/i) || [''])[0], 120)}`);
  c.ok((await box.locator('[role="alert"]').count()) === 0, 'an error alert is shown in the column search'); c.ok((await box.locator('[data-search-loading]').count()) === 0, 'the column search is still loading'); c.ok(!bad.length, `the column search answered ${bad.join(',')}`);
  const hits = await box.locator('[data-column-hit]').count(); const none = await box.locator('[data-search-none]').count(); c.ok(hits > 0 || none > 0, 'the column search shows neither columns nor a no-match line');
  return verdict(c, hits ? `${hits} filter columns listed` : 'columns searched, no match line shown'); });

step('REQ-182', async ({ page }) => { const c = checks(); if (!(await reviewPage(page))) return blocked(NOSID);
  const counts = await texts(page, '[data-testid="quality-bar-counts"]'); if (!counts.length) return blocked('no quality-bar count line on the Review page of this session');
  const odd = counts.filter((x) => !QUALITY_COUNT.test(x)); c.ok(!odd.length, `quality count not in the one wording "N of M use cases meet your quality bar": ${odd.join(' | ')}`);
  const forms = new Set(counts.map((x) => x.replace(/\d+/g, 'N'))); c.ok(forms.size <= 1, `more than one wording of the quality count: ${[...forms].join(' | ')}`);
  if (!(await buildPage(page))) return blocked(NOUC);
  const lines = await texts(page, '[data-value-estimate]'); if (!lines.length) return blocked('no estimate line on the Build card');
  c.ok(!lines.some((x) => /currency not known/i.test(x)), '"currency not known" is shown');
  const cannot = await texts(page, '[data-value-estimate="cannot"]');
  c.ok(cannot.every((x) => /^Cannot estimate yet: .*\bvalues each record by\b/.test(x)), `the cannot line gives no reason: ${trim(cannot.join(' | '), 140)}`);
  if (c.failures.length) return verdict(c, '');
  if (!cannot.length) return blocked('no "Cannot estimate yet" line on this use case, so its reason was not read');
  return verdict(c, `one quality wording (${counts.length}); the cannot line explains why; no "currency not known"`); });

step('REQ-188', async ({ page }) => { const c = checks(); const sid = await session(); if (!sid) return blocked(NOSID);
  await page.goto(`${APP}/#/monitor/${sid}`, { waitUntil: 'domcontentloaded' }); const card = '[data-testid="monitor-status"]';
  if (!(await appears(page, card, 30000))) { c.ok(false, 'no run status card on the Monitor page'); return verdict(c, ''); }
  const read = async () => clean(await page.locator(card).first().innerText()); const settled = await until(page, async () => !/^(Loading|Initializing)/.test(await read()), 30000); const t = await read();
  c.ok(!/^Cannot read this run/.test(t), `"Cannot read this run" shown for the user's own run: ${trim(t, 100)}`); c.ok(settled && WORKING_STATUS.test(t), `the run shows no progress, the card reads: ${trim(t, 100)}`);
  if (/^Running/.test(t)) c.ok(/\d+% complete|getting ready/.test(t), `Running without a progress figure: ${trim(t, 100)}`); return verdict(c, `Monitor card: ${trim(t, 100)}`); });

step('REQ-194', async ({ page }) => { const c = checks(); const d = await wizard(page); if (!d) return blocked('the Build MVP wizard did not open');
  if (!(await d.locator('[data-step-go="summary"]').count())) return blocked('no Review & build step in the wizard');
  await d.locator('[data-step-go="summary"]').first().click(); await settle(page, 1500);
  const result = await texts(d, '[data-picked-row="result"] [data-picked-value]'); c.ok(result.length === 1, 'no Result table row on the Summary step');
  if (result.length) c.ok(!result[0].includes('.') && !/^_inspire_/.test(result[0]), `result table not shown as a readable name: ${trim(result[0], 80)}`);
  const lab = d.locator('[data-picked-row="holdout"] dt').first(); c.ok((await lab.count()) === 1 && /^Hold back a share of/.test(clean(await lab.innerText())), 'label "Hold back a share of" absent from the Summary');
  if (await lab.count()) c.ok(await lab.evaluate((e) => e.scrollWidth <= e.clientWidth + 1), 'label "Hold back a share of" is cut off');
  const build = d.locator('[data-build-now]').first(); if (!(await build.count())) return blocked('no Build button on the Summary step');
  if (!(await build.isEnabled())) return blocked('the Build button is disabled on the Summary step');
  const t0 = Date.now(); await build.click(); const sp = await appears(page, '[data-progress-show]', 8000); c.ok(sp, `Show progress did not appear within 8 s (${Math.round((Date.now() - t0) / 1000)} s)`);
  return verdict(c, `Show progress after ${Math.round((Date.now() - t0) / 1000)} s; label intact`); });

step('REQ-195', mvp('#/status', async ({ page }) => { const c = checks(); const t = await body(page);
  c.ok(!/Indexed pandas Series|instead of NumPy|\bpandas\b|\bNumPy\b|\bDataFrame\b/i.test(t), `code-level note in App status: ${trim((t.match(/[^.]{0,40}(pandas|NumPy|DataFrame)[^.]{0,40}/i) || [''])[0], 100)}`); return verdict(c, 'App status has no code-level notes'); }));

step('REQ-196', async ({ page }) => { const c = checks(); let hit = 0; const guard = '[data-boot-guard="network"]';
  ignoreEvents(page, /net::ERR_CONNECTION_ABORTED|dynamically imported module/i);
  await page.route(/\.m?js(\?.*)?$/, (r) => { if (r.request().resourceType() === 'script') { hit++; return r.abort('connectionaborted'); } return r.continue(); });
  await page.goto(`${APP}/`, { waitUntil: 'domcontentloaded' }).catch(() => {}); await settle(page, 4000); await page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
  const shown = await appears(page, guard, 45000); c.ok(hit > 0, 'no module script request was aborted'); c.ok(shown, 'blank page: no visible message after the module script failed');
  if (shown) { const t = (await texts(page, guard)).join(' '); c.ok(/network connection changed/i.test(t) && /Reload to try again/i.test(t), `message does not say what happened and what to do: ${trim(t, 120)}`);
    c.ok((await page.locator(`${guard} button`).filter({ hasText: 'Reload' }).count()) === 1, 'no Reload button in the message'); }
  return verdict(c, `${hit} script requests aborted; the page shows the network message with Reload`); });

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

step('REQ-212', mvp('', async ({ page }) => { const c = checks();
  if (!(await page.getByLabel('Your question').count())) { const open = page.getByRole('button', { name: 'Ask Genie', exact: true }).or(page.getByRole('link', { name: 'Genie', exact: true })).first(); if (await open.count()) { await open.click(); await settle(page, 2000); } }
  if (!(await page.getByLabel('Your question').count())) return blocked('no Ask Genie question box in the App');
  const counted = await askGenie(page, 'How many records were added in the last 30 days?'); if (!counted) return blocked('Genie gave no answer to the counting question within 60 s');
  const note = (counted.match(/Genie counted [^.]*\./) || [''])[0]; c.ok(!/every row of every run/i.test(counted), `confusing counted note: ${trim(counted, 120)}`);
  const refusal = await askGenie(page, 'What is the weather on Mars?'); if (!refusal) return blocked('Genie gave no answer to the off-scope question within 60 s');
  c.ok(refusal.startsWith(OFF_TOPIC_LEAD), `the off-scope answer is not the polite refusal: ${trim(refusal, 120)}`);
  c.ok(refusal.length > OFF_TOPIC_LEAD.length + 20 && /Try asking, for example:|Ask about this use case/.test(refusal), `the refusal is terse, offers no way forward: ${trim(refusal, 120)}`);
  if (c.failures.length) return verdict(c, ''); if (!note) return blocked(`the counting answer carried no "Genie counted ..." note: ${trim(counted, 100)}`);
  return verdict(c, `${trim(note, 80)}; refusal offers ways forward`); }));

step('REQ-218', mvp('', async ({ page }) => { const c = checks(); const t = await body(page); const m = t.match(/Could not fix[^.]{0,200}/i);
  if (!m) return blocked('no "Could not fix" text on the App home (no failed part)'); c.ok(!/(\b[a-z]+_[a-z0-9_]+\b|Traceback|Exception|KeyError|NoneType|column\b.*\bnot found)/.test(m[0]), `jargon in: ${trim(m[0], 120)}`); return verdict(c, trim(m[0], 100)); }));

step('REQ-227', async ({ page }) => { const c = checks(); if (!(await buildPage(page))) return blocked(NOUC);
  try { await openFeatures(page); } catch { return blocked('no "Add or change features" button on the Build page'); }
  const dlg = '[data-vibe-features-dialog]'; const box = page.locator(`${dlg} [data-vibe-box="mvp"] textarea`).first(); if (!(await box.count())) return blocked('no vibe box in the features dialog');
  await box.fill('remove the KPI'); await page.locator(`${dlg} button`).filter({ hasText: 'Add vibe' }).first().click(); await settle(page, 1500);
  const waiting = await texts(page, `${dlg} [data-waiting="ask"]`); c.ok(waiting.some((x) => /remove the KPI/i.test(x)), 'the ask "remove the KPI" is not listed under Changes waiting');
  const lines = [...waiting, ...(await texts(page, `${dlg} [data-vibe-limit]`)), ...(await texts(page, '[data-vibe-route], [data-scope-note], [data-stage-note], [data-vibe-checklist], [data-held-ask]'))];
  for (const p of plainWordsProblems(lines.join(' | '))) c.ok(false, `${p}: ${trim(lines.join(' | '), 120)}`); return verdict(c, `the ask is listed; ${lines.length} status lines are plain text`); });

step('REQ-234', async ({ page }) => { const c = checks(); const r = await getApi('/api/defaults'); if (r.status !== 200 || !r.json) return blocked(`/api/defaults not readable (${r.status})`);
  const stamped = String(r.json.releaseLabel || r.json.agentVersion || '').trim(); c.ok(RELEASE_TAG.test(stamped), `the installer-stamped tag "${stamped}" is not a release tag (vN.N.N)`);
  await page.goto(`${APP}/`, { waitUntil: 'domcontentloaded' }); await settle(page, 3000); const tag = '[data-release-tag]:visible';
  if (!(await appears(page, tag, 20000))) { c.ok(false, 'no release tag visible in the installed App header or About footer'); return verdict(c, ''); }
  const shown = await texts(page, tag); c.ok(shown.every((x) => x === stamped), `visible tag ${shown.join(', ')} differs from the installer tag ${stamped}`); return verdict(c, `installed App shows ${shown[0]} = installer tag ${stamped}`); });

step('REQ-236', async ({ page }) => { const c = checks(); const url = a['waiting-app'] || a['mvp-app']; if (!url) return blocked('no App waiting for access (--waiting-app)');
  const bad = []; let rec = 0; page.on('response', (r) => { const u = new URL(r.url()); if (u.pathname === '/api/records') { rec = r.status(); } if (r.status() >= 400 && u.pathname.startsWith('/api/')) bad.push(`${u.pathname} ${r.status()}`); });
  await page.goto(url.replace(/#.*$/, ''), { waitUntil: 'domcontentloaded' }); await settle(page, 6000); c.ok(rec === 200, `/api/records answered ${rec || 'nothing'}`); c.ok(!bad.length, `4xx/5xx: ${bad.join(', ')}`);
  c.ok(/waiting|access/i.test(await body(page)), 'no waiting state shown'); return verdict(c, '/api/records 200 with the waiting state'); });

step('REQ-237', async ({ page }) => { const c = checks(); if (!(await buildPage(page))) return blocked(NOUC);
  const show = page.locator('[data-progress-show][aria-expanded="false"]').first(); if (await show.count()) { await show.click(); await settle(page, 1500); }
  const status = await texts(page, '[data-build-headline], [data-build-summary-reason], [data-progress-step], [data-build-reason], [data-stage-note], [data-asset-failure], [data-asset-note]');
  if (!status.length) return blocked('no build status text on the Build page (no MVP build started for the use case)');
  const labels = await texts(page, '[data-stage], [data-asset-tile]'); c.ok(labels.length > 0, 'no per-part labels on the Build page');
  const bad = [...status, ...labels].filter((x) => INTERNAL_PAGE_ID.test(x)); c.ok(!bad.length, `internal id shown: ${trim(bad[0] || '', 120)}`);
  return verdict(c, `${status.length} status lines and ${labels.length} part labels use titles, no internal id`); });

step('REQ-239', async ({ page }) => { const c = checks(); const opens = []; for (let i = 0; i < 2; i++) { if (!(await buildPage(page))) return blocked(NOUC);
    const dlg = page.getByRole('dialog').filter({ hasText: /Lakebase/ }).first(); opens.push(await dlg.count() ? await dlg.innerText() : ''); await page.keyboard.press('Escape'); }
  if (!opens[0]) return blocked('no Lakebase Permission Required dialog opened (grants already complete)'); c.ok(/Optional/i.test(opens[0]), 'dialog does not say Optional'); c.ok(!opens[1], 'dialog shown again for the same grant list'); return verdict(c, 'Optional Lakebase dialog shown once'); });

step('REQ-243', async ({ page }) => { const c = checks(); if (!(await reviewPage(page))) return blocked(NOSID); const t = await body(page);
  const lab = a['filter-label']; if (!lab) return blocked('no data-filter label for the run (--filter-label)'); const names = await page.locator('[data-row-key] h3, [data-row-title]').allInnerTexts();
  c.ok(names.length > 0 && names.some((n) => n.toLowerCase().includes(String(lab).toLowerCase())), `label "${lab}" absent from use-case names: ${trim(names.slice(0, 3).join(' | '), 140)}`); return verdict(c, `label "${lab}" in use-case names`); });

step('REQ-258', mvp('', async ({ page }) => { const c = checks(); const t = await body(page);
  if (!/duplicate|merge/i.test(t)) return blocked('the opened App is not a duplicate-merge App (no duplicate or merge wording on its home)');
  c.ok(!/forecast|simple guess/i.test(t), `forecast copy shown in a duplicate-merge App: ${trim((t.match(/[^.]{0,40}(forecast|simple guess)[^.]{0,40}/i) || [''])[0], 100)}`);
  c.ok(!INTERNAL_PAGE_ID.test(t), `use-case id shown on the home: ${(t.match(INTERNAL_PAGE_ID) || [''])[0]}`);
  const genie = '[aria-label="Ask Genie"] .g-h'; if (!(await page.locator(genie).count())) { const open = page.getByRole('button', { name: 'Ask Genie', exact: true }).or(page.getByRole('link', { name: 'Genie', exact: true })).first(); if (await open.count()) { await open.click(); await settle(page, 2000); } }
  const title = await texts(page, genie); c.ok(title.length > 0, 'no Ask Genie title'); c.ok(!title.some((x) => INTERNAL_PAGE_ID.test(x)), `use-case id in the Ask Genie title: ${trim(title.join(' '), 100)}`);
  const runs = page.getByRole('link', { name: /^Runs$/ }).or(page.getByRole('button', { name: /^Runs$/ })).first(); if (!(await runs.count())) return blocked('no Runs link in the App');
  await runs.click(); await settle(page, 3000); const head = await texts(page, 'section[aria-label="Runs"] h2'); c.ok(head.includes('Runs'), `no "Runs" heading: ${head.join(' | ')}`);
  const rt = (await texts(page, 'section[aria-label="Runs"]')).join(' '); c.ok(!INTERNAL_PAGE_ID.test(rt) && !/forecast|simple guess/i.test(rt), `id or forecast copy on the Runs page: ${trim(rt.match(INTERNAL_PAGE_ID)?.[0] || 'forecast', 60)}`);
  return verdict(c, 'no forecast copy, no use-case ids on home, Ask Genie title and Runs'); }));

step('REQ-266', wiz(async ({ d }) => { const c = checks(); if (!(await goStep(d, 'Data groups'))) return blocked('no Data groups step'); const t = await d.innerText();
  c.ok(!/choosing columns is refused/i.test(t), '"choosing columns is refused" shown'); c.ok(/whole data/i.test(t) && /one group/i.test(t), 'no plain statement that whole data is one group'); return verdict(c, 'Whole data stated as one group'); }));

step('REQ-272', wiz(async ({ d }) => { if (!(await goStep(d, 'Data groups'))) return blocked('no Data groups step'); return checkLoadGroups(d, d.page()); }));

step('REQ-278', wiz(async ({ d }) => { const c = checks(); const tab = d.getByRole('tab', { name: /App Style/ }).or(d.getByRole('button', { name: /App Style/ })).first(); if (!(await tab.count())) { await goStep(d, 'Look'); }
  const tab2 = d.getByRole('tab', { name: /App Style/ }).or(d.getByRole('button', { name: /App Style/ })).first(); c.ok((await tab2.count()) > 0, 'App Style tab not reachable'); if (await tab2.count()) await tab2.click(); await settle(d.page(), 1500);
  const groups = await d.locator('[data-style-choice], [role="radiogroup"]').all(); for (const g of groups) { const n = await g.getByText(/^Recommended$/).count(); c.ok(n === 1, `a choice shows ${n} Recommended badges`); } c.ok(groups.length > 0, 'no style choices found'); return verdict(c, `${groups.length} choices, one Recommended badge each`); }));

step('REQ-283', async ({ page }) => { await launchPage(page); return checkWholeSchemaPick(page); });

step('REQ-289', async ({ page }) => (await mvpPage(page, '#/work')) ? checkWorkScreen(page) : blocked(NO_MVP));

step('REQ-291', mvp('', async ({ page }) => { const c = checks(); const title = await page.locator('h1').first().innerText().catch(() => ''); c.ok(!!title, 'no page title'); c.ok(!/(\(renamed\)|\brenamed\b|\bwas\b|\(old\)|_v\d+|\bcopy\b)/i.test(title), `stale rename suffix in title "${title}"`); return verdict(c, `title "${title}"`); }));

step('REQ-296', async ({ page }) => { const c = checks(); const url = a['group-app'] || a['mvp-app']; if (!url) return blocked('no group-owned App (--group-app)');
  await page.goto(url.replace(/#.*$/, ''), { waitUntil: 'domcontentloaded' }); await settle(page, 5000); const d = page.getByRole('dialog').filter({ hasText: /Permission Required/ }).first(); if (!(await d.count())) return blocked('no Permission Required dialog for the group-owned App');
  const t = await d.innerText(); c.ok(/People in .+ open/i.test(t), `sentence not "People in <group> open": ${trim(t, 140)}`); c.ok(!/admins opens/i.test(t), '"admins opens the App" shown'); return verdict(c, 'sentence names the group'); });

step('REQ-297', async ({ page }) => { const c = checks(); const url = a['empty-app'] || a['mvp-app']; if (!url) return blocked('no App with a 0-result use case (--empty-app)'); await page.goto(url.replace(/#.*$/, '') + '/#/work', { waitUntil: 'domcontentloaded' }); await settle(page, 6000); const t = await body(page);
  if (!/checked \d+ records/i.test(t) && !/Not recorded/i.test(t)) return blocked('the Work screen shows no run summary'); c.ok(/This run checked [\d,]+ records and found nothing to act on/.test(t), 'no "This run checked N records and found nothing to act on"'); c.ok(!/Not recorded/.test(t), '"Not recorded" shown'); return verdict(c, 'zero-result wording present'); });

step('REQ-310', async ({ page }) => { const url = a['mvp-app']; const token = a['user2-token'];
  if (!url) return blocked(NO_MVP); if (!token || token === true) return blocked(`needs ${NO_USER2}`);
  const { context, page2 } = await secondUserPage(page, url, token); try { return await checkGrantPath(page2, url.replace(/#.*$/, '')); } finally { await context.close(); } });

step('REQ-315', async ({ page }) => { const c = checks(); const t = refusedTable(a); if (!t) return blocked(NO_REFUSED);
  const checkAnswers = []; page.on('response', async (r) => { if (new URL(r.url()).pathname === '/api/access-request/check') checkAnswers.push(await r.json().catch(() => null)); });
  try { await openStartWizardData(page, t); } catch (e) { return blocked(`the Start wizard Data step did not open: ${trim(e.message, 120)}`); }
  await tickAndRead(page, t); const dlg = page.locator('[data-permission-dialog]').first();
  if (!(await dlg.count())) return blocked('no Permission Required dialog opened'); await settle(page, 3000);
  const ans = checkAnswers.find((x) => x && Array.isArray(x.destinations)); if (!ans) return blocked('the dialog asked no access-request check');
  c.ok(ans.offered === true, `Request access not offered: ${trim(ans.reason, 120)}`); c.ok((await dlg.locator('[data-request-access]').count()) === 1, 'no Request access button in the dialog');
  const bad = (ans.destinations || []).filter((x) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)); c.ok((ans.destinations || []).length > 0 && !bad.length, `destinations are not owner emails: ${trim((ans.destinations || []).join(', ') || 'none', 120)}`);
  return verdict(c, `Request access offered to ${(ans.destinations || []).join(', ')}`); }, { expectedBad: ['403 POST /api/run/check'] });

step('REQ-316', async ({ page }) => { await launchPage(page); const ui = await checkLabelBox(page); if (!ui.ok || /disabled/.test(ui.evidence)) return ui;
  const sid = a['label-session']; if (!sid || sid === true) return blocked(`the label box keeps the label; to prove it is sent needs ${NO_LABEL_RUN} with no row filter`);
  const r = await runLog(sid); if (!r.text) return blocked(r.why); const c = checks(); c.ok(!!firedOf(r.text), `run ${sid} has no [DATA-FILTER-LABEL FIRED] line: the label was not sent or the Data Filter Label step did not run`);
  return verdict(c, `${ui.evidence}; run ${sid} ran the Data Filter Label step`); });

step('REQ-318', async () => { const sid = a['label-session']; if (!sid || sid === true) return blocked(`needs ${NO_LABEL_RUN} whose names missed the label (--label-session)`);
  const r = await runLog(sid); return r.text ? checkLabelRun(r.text) : blocked(r.why); });

step('REQ-322', wiz(async ({ page, d }) => { const c = checks(); await goStep(d, 'What'); const app = d.locator('[data-output="app"]').first(); const genie = d.locator('[data-output="genie"], [data-output="agent"]').first(); if (!(await genie.count())) return blocked('no Genie Agent card'); const ticked = await genie.locator('input[type=checkbox]').isChecked().catch(() => false);
  if (ticked) c.ok(/\S{3,}/.test((await genie.innerText()).replace(/Genie Agent/i, '')) && (await genie.innerText()).split('\n').length <= 4, 'Genie Agent is ticked without a one-line reason'); return verdict(c, ticked ? 'Genie Agent ticked with a reason' : 'Genie Agent not pre-ticked'); }));

step('REQ-323', async ({ page }) => { const c = checks(); if (!(await buildPage(page))) return blocked(NOUC); const good = page.getByRole('button', { name: /All Good/ }).first(); if (!(await good.count())) return blocked('no All Good button');
  await good.click(); const go = page.getByRole('button', { name: /Build it Now/ }).first(); await go.waitFor({ timeout: 10000 }).catch(() => {}); if (!(await go.count())) return blocked('no Build it Now button'); await go.click();
  const ok = await page.getByText(/queued|Building/i).first().waitFor({ timeout: 10000 }).then(() => true).catch(() => false); c.ok(ok, 'no queued/Building state within 10 s'); await page.reload({ waitUntil: 'domcontentloaded' }); await settle(page, 4000); const t = await body(page);
  c.ok(!/No MVP started yet/i.test(t) && !/0 BUILDING/.test(t), '"No MVP started yet / 0 BUILDING" shown after reload'); c.ok(/queued|Building/i.test(t), 'no queued/Building state after reload'); return verdict(c, 'queued/Building within 10 s and after reload'); });

step('REQ-324', async ({ page }) => { const sid = await session(); if (!sid) return blocked(NOSID); return checkAccessWait(await openAccessWait(page, sid, { UC_SELECT, rowOfUc }), page); });

step('REQ-325', wiz(async ({ page, d }) => { const c = checks(); await goStep(d, 'What'); const card = d.locator('[data-output="app"]').first(); await card.waitFor({ timeout: 15000 }).catch(() => {}); const cb = card.locator('input[type=checkbox]').first();
  const box = await card.boundingBox(); if (!box) return blocked('no Agentic App card'); const before = await cb.isChecked().catch(() => null); await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(500); const one = await cb.isChecked().catch(() => null);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(500); const two = await cb.isChecked().catch(() => null);
  c.ok(one === !before, `first real click left the card ${one} (was ${before})`); c.ok(two === before, `second click left the card ${two}, expected ${before}`); return verdict(c, 'real mouse: first click toggles, second reverts'); }));

step('REQ-341', mvp('#/agent', async ({ page }) => { const c = checks(); const cards = page.locator('[data-todo-card], [data-first-card], [data-agent-card]'); const n = await cards.count(); if (n < 3) return blocked(`${n} cards under What to do first`);
  const texts = await cards.evaluateAll((l) => l.slice(0, 3).map((e) => e.innerText.replace(/\s+/g, ' '))); c.ok(new Set(texts).size === 3, 'two cards are identical'); const recs = texts.map((t) => (t.match(/[A-Z0-9][\w-]{3,}/) || [''])[0]); c.ok(new Set(recs).size === 3, `cards share one record: ${recs.join(',')}`); return verdict(c, 'three cards differ in record and evidence'); }));

step('REQ-342', mvp('#/agent', async ({ page }) => { const c = checks(); const inp = page.getByPlaceholder('Ask about this use case, or tell me what to do').first(); if (!(await inp.count())) return blocked('no Agent input with the placeholder');
  await inp.click(); await page.keyboard.type('hello', { delay: 40 }); c.ok((await inp.inputValue()) === 'hello', `typed text shows "${await inp.inputValue()}"`); await inp.press('Enter'); await settle(page, 15000); c.ok((await body(page)).length > 200 && (await page.locator('[data-agent-answer], [data-agent-message], [role="log"]').count()) > 0, 'the agent did not answer'); return verdict(c, 'typed text appears; the agent answers'); }));

step('REQ-343', mvp('#/agent', ({ page }) => checkRecordLink(page)));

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
