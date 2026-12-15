// REQ-189 E2E: Build MVP -> generated App -> its Genie -> one vibe change -> rebuild. One phase per run so a long build is never waited on (REQ-1088).
//   --phase build --session ID [--uc TITLE]            press Build MVP, accept the defaults, record the build run id in results.json, stop
//   --phase app --session ID [--uc TITLE] [--genapp URL] [--question TEXT]   open the generated App, check its pages, ask its Genie one question
//   --phase show --session ID [--genapp URL] --marker WORD   V03 alone after the rebuild ended: WORD is on the generated App
//   --phase vibe [--queued] [--waitbtn MIN] --session ID [--uc TITLE] [--genapp URL] --vibe TEXT --marker WORD   send one vibe change, wait for the rebuild, check WORD shows
// Shared with journey.mjs through walklib.mjs (context, log slices, settle, results); the pure parts are in walk189lib.mjs.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { runIdFromSubmit, appUrlFromHistory, runIdFromHistory, genieAnswered, vibeShows } from './walk189lib.mjs';

const a = args();
const out = a.out, phase = a.phase || 'build', session = a.session || '';
if (!session) throw new Error('--session required');
const res = results(out, { walk: `walk189-${phase}`, phase, session });
const meta = {};
const save = () => { res.meta = meta; res.save(); };
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const browser = await launch();
const ctx = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const { page, log, viewport } = ctx;
const host = new URL(APP).host;
const api = { submit: null, history: null };
page.on('response', async (r) => {
  try {
    const u = new URL(r.url()); if (u.host !== host) return;
    if (u.pathname === '/api/inspire/implement/submit' && r.request().method() === 'POST') api.submit = await r.json().catch(() => null);
    if (u.pathname === '/api/inspire/implement/history') api.history = await r.json().catch(() => null);
  } catch { /* response gone */ }
});
const text = () => page.locator('body').innerText();
// The run id of the build the click just started: the submit answer, else the build history (a slow workspace answers {state: starting, launch_id}; REQ-189 walk189o: the vibe rebuild lacked this and failed "rebuild not started" while the build ran).
const startedRunId = async (sinceIso) => {
  for (let k = 0; k < 40 && !api.submit; k++) await page.waitForTimeout(3000);
  meta.submitBody = api.submit ? JSON.stringify(api.submit).slice(0, 600) : null;
  let id = runIdFromSubmit(api.submit);
  for (let k = 0; k < 30 && !id; k++) { id = runIdFromHistory(api.history, sinceIso); if (!id) { await page.waitForTimeout(5000); if (k % 4 === 3) { await page.goto(`${APP}/#/implement`, { waitUntil: 'domcontentloaded' }); await settle(page, 3000); } } }
  return id;
};
const dlg = page.locator('[role=dialog]');

async function row(id, title, fn) {
  const m = mark(log); const r = { id, title, viewport }; const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, 1000);
  r.shot = `shots/${id}_${viewport}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m)); r.url = page.url().replace(APP, ''); r.seconds = Math.round((Date.now() - t0) / 1000);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  res.rows.push(r); save(); note(`${r.rag} ${id} err=${r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  return r;
}
// The use case: --uc, else the first row that offers Build MVP.
async function openReview() {
  await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ state: 'visible', timeout: 60000 });
}
const buildBtn = () => (a.uc
  ? page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${a.uc}`, exact: true }) }).filter({ has: page.getByRole('button', { name: /Build MVP/ }) }).last().getByRole('button', { name: /Build MVP/ })
  : page.getByRole('button', { name: /^Build MVP/ })).first();

async function genappUrl() {
  if (a.genapp) return a.genapp;
  await page.goto(`${APP}/#/implement`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
  const open = page.locator('[data-open-app]').first();
  if (await open.count()) return open.getAttribute('href');
  return appUrlFromHistory(api.history, null);
}

if (phase === 'build') {
  await row('B01_review', 'Review lists the use cases', async () => { await openReview(); });
  await row('B02_build_dialog', 'Build MVP opens the wizard', async () => { await buildBtn().click(); await dlg.first().waitFor({ state: 'visible' }); await settle(page, 3000); });
  await row('B03_submit', 'Accept the defaults and press All Good, Build it Now; record the build run id', async () => {
    const fin = dlg.getByRole('button', { name: /^All Good, Build it Now$/ });
    const n = dlg.getByRole('button', { name: /^Next/ }).first();
    for (let k = 0; k < 14 && !(await fin.count()); k++) {
      await fin.or(n).first().waitFor({ state: 'visible', timeout: 30000 }); // the final label can lag a step (access check); never click Next that is not there
      if (await fin.count()) break;
      for (let w = 0; w < 60 && (await n.isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      await n.click(); await page.waitForTimeout(2500);
    }
    await fin.first().waitFor({ state: 'visible', timeout: 20000 });
    for (let w = 0; w < 60 && !(await fin.first().isEnabled().catch(() => false)); w++) await page.waitForTimeout(3000); // the label changes while access is checked
    await fin.first().click({ timeout: 15000 }).catch(() => fin.first().evaluate((e) => e.click())); // a sticky banner can cover the button (journey.mjs W03 does the same)
    meta.buildStarted = new Date(Date.now() - 5000).toISOString();
    meta.buildRunId = await startedRunId(meta.buildStarted);
    meta.historyLatest = JSON.stringify(api.history?.latest || []).slice(0, 1500);
    if (!meta.buildRunId) throw new Error(`no run id in the submit answer: ${meta.submitBody}`);
    note(`BUILD_RUN_ID=${meta.buildRunId}`);
    return { buildRunId: meta.buildRunId };
  });
}

if (phase === 'app') {
  let url = null;
  await row('A01_find_app', 'The generated App URL is on the Build page', async () => { url = await genappUrl(); meta.genapp = url; if (!url) throw new Error('no generated App URL yet (build not published)'); });
  if (url) {
    await row('A02_app_pages', 'Generated App pages load with no console errors or 4xx/5xx', async () => {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
      const body = (await text()).trim(); if (body.length < 100) throw new Error('generated App page is (nearly) empty');
      const links = await page.locator('a[href^="#/"], nav a, [role=tab]').evaluateAll((l) => l.map((x) => x.getAttribute('href') || x.innerText).slice(0, 8));
      meta.pages = links;
      for (const l of links) { if (String(l).startsWith('#/')) { await page.goto(new URL(l, url).href, { waitUntil: 'domcontentloaded' }); await settle(page, 2500); if ((await text()).trim().length < 50) throw new Error(`page ${l} empty`); } }
    });
    await row('A03_genie', 'Ask the App Genie one question and an answer comes back', async () => {
      const q = a.question || 'How many records are there?';
      await page.goto(url, { waitUntil: 'domcontentloaded' }); await settle(page, 3000);
      const gen = page.getByRole('link', { name: /genie/i }).or(page.getByRole('button', { name: /genie|ask/i })).first();
      if (await gen.count()) { await gen.click(); await settle(page, 3000); }
      const box = page.getByRole('textbox').last(); await box.waitFor({ state: 'visible', timeout: 20000 });
      const before = await text(); await box.fill(q); await box.press('Enter');
      let after = before;
      for (let k = 0; k < 60 && !genieAnswered(before, after, q); k++) { await page.waitForTimeout(5000); after = await text(); }
      writeFileSync(`${out}/genie_answer.txt`, after);
      if (!genieAnswered(before, after, q)) throw new Error('no Genie answer within 5 min');
    });
  }
}

if (phase === 'show') {
  // V03 on its own, once the rebuild has ended: the marker word is on the generated App.
  if (!a.marker) throw new Error('--marker WORD required');
  await row('V03_shows', 'After the rebuild the change shows', async () => {
    const url = await genappUrl(); meta.genapp = url; if (!url) throw new Error('no generated App URL');
    await page.goto(url, { waitUntil: 'domcontentloaded' }); await settle(page, 6000);
    const t = await text(); if (!vibeShows('', t, a.marker)) throw new Error(`"${a.marker}" not on the App`);
  });
}

if (phase === 'vibe') {
  if (!a.vibe || !a.marker) throw new Error('--vibe TEXT and --marker WORD required');
  let before = '';
  await row('V01_before', 'Record the generated App before the vibe', async () => { const url = await genappUrl(); meta.genapp = url; if (!url) throw new Error('no generated App URL'); await page.goto(url, { waitUntil: 'domcontentloaded' }); await settle(page, 5000); before = await text(); });
  await row('V02_send', 'Send one vibe change and start the rebuild', async () => {
    await openReview(); // the Implement page needs the session open first (REQ-189 harness: /#/implement alone lands on home)
    await page.getByRole('link', { name: /Build/ }).or(page.getByRole('button', { name: /^04 Build|Build$/ })).first().click({ timeout: 30000 }); await settle(page, 5000); // the header Build tab keeps the open session
    if (a.uc) await page.locator('[data-implement-rail] button').filter({ hasText: a.uc }).first().click({ timeout: 30000 });
    await settle(page, 3000);
    await page.locator('[data-vibe-features]').first().click({ timeout: 30000 }); await settle(page, 2000);
    // --queued: the vibe is already under "Changes waiting" (a walk that was blocked by a running build left it there): do not add it twice.
    const waiting = a.queued && (await dlg.first().innerText()).split('Built with')[0].includes(a.vibe);
    if (!waiting) {
      await page.locator('[data-vibe-box=mvp] textarea').first().fill(a.vibe);
      await page.getByRole('button', { name: /^Add vibe$/ }).click({ timeout: 15000 }); await settle(page, 1500);
    }
    // The rebuild button is disabled while a build runs ("A build is running. Vibes you add wait for the next build."): wait for it up to --waitbtn minutes (default 5), never a 20 s click timeout.
    const rb = page.locator('[data-rebuild]').first();
    await rb.waitFor({ state: 'visible', timeout: 30000 });
    const tb = Date.now();
    while (!(await rb.isEnabled().catch(() => false)) && Date.now() - tb < (Number(a.waitbtn) || 5) * 60000) await page.waitForTimeout(15000);
    meta.waitedForButtonSeconds = Math.round((Date.now() - tb) / 1000);
    if (!(await rb.isEnabled().catch(() => false))) throw new Error(`rebuild button still disabled after ${meta.waitedForButtonSeconds}s (a build is still running)`);
    const sinceIso = new Date(Date.now() - 5000).toISOString();
    await rb.click({ timeout: 20000 });
    meta.buildRunId = await startedRunId(sinceIso); if (!meta.buildRunId) throw new Error(`rebuild not started: no run id in the submit answer or the build history: ${meta.submitBody}`);
  });
  if (!a.noshow) await row('V03_shows', 'After the rebuild the change shows', async () => {
    const t0 = Date.now(); let after = '';
    while (Date.now() - t0 < 4 * 60000 && !vibeShows(before, after, a.marker)) { await page.waitForTimeout(20000); await page.goto(meta.genapp, { waitUntil: 'domcontentloaded' }); await settle(page, 4000); after = await text(); }
    if (!vibeShows(before, after, a.marker)) throw new Error(`"${a.marker}" not on the App after 4 min (rebuild ${meta.buildRunId}); use the WAITING line and re-run this phase later`);
  });
}
save();
console.log(`WALK189_${phase.toUpperCase()}_RUN=${meta.buildRunId || ''}`);
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
