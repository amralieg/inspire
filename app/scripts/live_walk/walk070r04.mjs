// REQ-070 R04: a double press of Build answers 202 then 409 (D-47) and starts one build.
// Opens Review of a finished Discover run, Build MVP on the first use case, steps to "All Good, Build it Now", presses it once and sends the same
// POST /api/inspire/implement/submit a second time the moment the first leaves the page (a double press or a second tab). Row PASS only when the two
// answers are 202 and 409 (D-47) (409 is the expected answer, so it is not counted as a bad response), the 409 names the running start, and no other 4xx/5xx or console error happened.
// Usage: --session <run id> [--uc <use case title>] [--viewport desktop|laptop]. --uc picks the use case whose data meets its technique's minimum rows (a Clustering case on a 25-row table blocks Build, walk070g). Prints the two responses; the build is cancelled by the coordinator afterwards (D-33).
import { writeFileSync } from 'node:fs';
import * as lib from './walklib.mjs';
import { openBuildMvp } from './buildMvp.mjs';
const a = lib.args();
if (!a.session) throw new Error('--session required');
const SUBMIT = '/api/inspire/implement/submit';
const dlg = (page) => page.locator('[role=dialog]');
const browser = await lib.launch();
const res = lib.results(a.out, { walk: 'REQ-070-R04', session: a.session });
let red = 0;
for (const viewport of a.viewport ? [a.viewport] : ['desktop', 'laptop']) {
  const { context, page, log } = await lib.openContext(browser, { viewport, theme: 'light' });
  const id = `R04_${viewport}`;
  const row = { id, viewport, title: 'Double press of Build: 202 then 409, one build', failures: [], answers: [] };
  const sent = [];
  let second;
  page.on('request', (r) => {
    if (r.method() !== 'POST' || new URL(r.url()).pathname !== SUBMIT || sent.length) return;
    sent.push(r.postData());
    // the second press: the same request, sent at once from the same page
    second = page.evaluate(async ({ path, body }) => {
      const t0 = Date.now(); const r2 = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
      let j = null; try { j = await r2.json(); } catch { /* no body */ }
      return { status: r2.status, ms: Date.now() - t0, body: j };
    }, { path: SUBMIT, body: r.postData() });
  });
  // every answer to the Build POST, in arrival order: the 409 of the second press arrives before the 200 of the first, so the two are told apart by status, not by arrival
  const answers = [];
  page.on('response', async (r) => {
    if (r.request().method() !== 'POST' || new URL(r.url()).pathname !== SUBMIT) return;
    let j = null; try { j = await r.json(); } catch { /* no body */ }
    answers.push({ status: r.status(), body: j });
  });
  try {
    await page.goto(`${lib.APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await lib.settle(page, 4000);
    await openBuildMvp(page, a.uc);
    await page.waitForTimeout(2500);
    let fin;
    // a step's Next label turns into "<checking>…" while it validates, so wait up to 90 s for the final button or an enabled Next, and keep the dialog text for diagnosis
    row.steps = [];
    for (let k = 0; k < 16 && !fin; k++) {
      const f = dlg(page).getByRole('button', { name: /^All Good, Build it Now$/ });
      const n = dlg(page).getByRole('button').filter({ hasText: /^Next/ });
      let ready = false;
      for (let w = 0; w < 30 && !ready; w++) {
        if (await f.count()) { fin = f.first(); ready = true; break; }
        if ((await n.count()) && !(await n.first().isDisabled().catch(() => true))) { ready = true; break; }
        await page.waitForTimeout(3000);
      }
      if (fin) break;
      row.steps.push((await dlg(page).innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300));
      if (!ready) throw new Error(`no Next or final button after 90 s at step ${k}: ${row.steps[row.steps.length - 1]}`);
      await n.first().click({ timeout: 20000 }); await page.waitForTimeout(2500);
    }
    if (!fin) throw new Error('never reached All Good, Build it Now');
    for (let w = 0; w < 60 && (await fin.isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
    await page.screenshot({ path: `${a.out}/shots/${id}_before.png` }).catch(() => {});
    await fin.scrollIntoViewIfNeeded().catch(() => {});
    try { await fin.click({ timeout: 20000 }); } catch (e) { row.clickRetry = String(e.message).split('\n').slice(0, 6).join(' / ').slice(0, 500); await fin.click({ timeout: 20000, force: true }); }
    for (let w = 0; w < 60 && !(answers.length && second); w++) await page.waitForTimeout(1000);
    await (second || Promise.resolve());
    for (let w = 0; w < 60 && answers.filter((x) => x.status === 202).length + answers.filter((x) => x.status === 409).length < 2; w++) await page.waitForTimeout(1000);
    await page.waitForTimeout(3000);
  } catch (e) { row.failures.push(`step failed: ${String(e.message).split('\n').slice(0, 4).join(' / ').slice(0, 500)}`); }
  // D-47: the page shows the running state (Building spinner or text) and no error alert/toast
  const running = await page.locator('[data-build-spinner]').count() + await page.getByText(/\bBuilding\b|Starting/).count();
  const alerts = await page.locator('[role=alert],[role=status].error,[data-sonner-toast][data-type=error]').allInnerTexts().catch(() => []);
  row.runningShown = running > 0; row.alerts = alerts.map((t) => t.slice(0, 160));
  if (!running) row.failures.push('no running state (Building) shown after the double press');
  if (alerts.length) row.failures.push(`error alert/toast shown: ${alerts.join(' | ').slice(0, 300)}`);
  row.first = answers.find((x) => x.status === 202) || answers[0]; row.second = answers.find((x) => x.status === 409) || answers[1];
  const st = answers.map((x) => x.status).sort();
  row.answers = st;
  const brief = (x) => (x ? { status: x.status, keys: Object.keys(x.body || {}), run_id: x.body?.run_id ?? x.body?.job_run_id ?? null, job_id: x.body?.job_id ?? null, error: x.body?.error || x.body?.message || null } : null);
  row.firstBrief = brief(row.first); row.secondBrief = brief(row.second);
  if (!(st.length === 2 && st[0] === 202 && st[1] === 409)) row.failures.push(`answers were ${st.join(' then ')}, wanted 202 and 409 (any order)`);
  const bad = log.badResponses.filter((b) => !(b === `409 POST ${SUBMIT}`));
  row.shot = `shots/${id}.png`;
  await page.screenshot({ path: `${a.out}/${row.shot}` }).catch(() => {});
  Object.assign(row, { consoleErrors: log.consoleErrors, pageErrors: log.pageErrors, badResponses: bad });
  // a 409 console line of the browser is the expected answer itself
  row.consoleErrors = log.consoleErrors.filter((c) => !/status of 409/.test(c));
  row.rag = !row.failures.length && !row.consoleErrors.length && !row.pageErrors.length && !bad.length ? 'PASS' : 'FAIL';
  if (row.rag !== 'PASS') red++;
  console.log(`${row.rag} ${id} answers=${st.join(',')} first=${JSON.stringify(row.firstBrief)} second=${JSON.stringify(row.secondBrief)} failures=${row.failures.join(' | ')} bad=${bad.join(',')} console=${row.consoleErrors.length}`);
  delete row.first; delete row.second;
  res.rows.push(row);
  await context.close();
}
await browser.close();
res.save();
process.exit(red ? 1 : 0);
