// REQ-037: when the App cannot read a source table, Next on the Data step of the Build wizard no longer stops; the wizard reaches "Review & build", which shows the refusal and the access button.
// Usage: --session <id> [--uc <title>] --expect refused|readable [--prefix REQ-037]. Both viewports (1440x900, 1280x800), Next on every step, one screenshot per viewport.
// The only console error allowed is the 403 of the readiness count (refused case); any other console error, page error or 4xx/5xx is FAIL.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const session = a.session;
if (!session) throw new Error('--session required');
const expectRefused = (a.expect || 'refused') === 'refused';
const prefix = a.prefix || 'REQ-037';
const REASON = 'The App cannot read its sources yet, so the build cannot start. Grant access first, then build.';
const ACCESS = 'Let go/inspire read these tables';
// the last step is the summary step; the short flow (How to build, What, Look, Build) labels it "Build", the long flow "Review & build".
const LAST = /(^|\d\. )(Review & build|Build)$/;
const res = results(out, { walk: 'walk037', session, expect: a.expect || 'refused' });
const browser = await launch();
console.log('ASSETS_HOME', APP);
for (const vp of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport: vp, theme: 'light' });
  const id = `${prefix}_${vp}`;
  const r = { id, viewport: vp, expect: a.expect || 'refused', failures: [], steps: [] };
  const m = mark(log);
  r.unreadBodies = [];
  page.on('response', async (resp) => { try { const t = await resp.text(); if (resp.url().includes('/api/') && t.includes('app_unreadable') && !t.includes('"app_unreadable":null')) r.unreadBodies.push(`${resp.status()} ${resp.url().split('?')[0].split('/').slice(-3).join('/')} ${t.slice(t.indexOf('app_unreadable'), t.indexOf('app_unreadable') + 500)}`); } catch (e) { /* body gone */ } });
  try {
    await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    r.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    r.setupShown = (await page.getByText(/Set up go\/inspire|Setup wizard|Finish setting up/i).count()) > 0;
    await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ state: 'visible', timeout: 60000 });
    const btn = page.getByRole('button', { name: /^(Build|Rebuild) MVP/ }).first();
    await btn.click();
    const dlg = page.locator('[role=dialog]').first();
    await dlg.waitFor({ state: 'visible', timeout: 30000 });
    const current = () => page.locator('[data-wizard-header] [aria-current="step"]').first().innerText().then((t) => t.replace(/\s+/g, ' ').trim()).catch(() => '');
    r.steps.push(await current());
    for (let k = 0; k < 14; k++) {
      const here = await current();
      if (LAST.test(here)) break;
      const gone = dlg.getByText(/is not one go\/inspire built that you can open/);
      if (await gone.count()) { await dlg.getByRole('radio', { name: /Create a new App/ }).first().check().catch(() => {}); await page.waitForTimeout(1500); }
      // the App-level Permission Required dialog opens once per grant list (permissionBus); a person closes it before pressing Next, so the walk does too and records it.
      const perm = page.locator('[data-permission-dialog]');
      if (await perm.count()) { r.permissionDialog = (r.permissionDialog || 0) + 1; await perm.first().getByRole('button', { name: /^(Close|×)$/ }).first().click().catch(() => page.keyboard.press('Escape')); await page.waitForTimeout(800); }
      const n = dlg.getByRole('button', { name: /^Next/ }).first();
      for (let w = 0; w < 60 && (await n.isDisabled().catch(() => false)); w++) await page.waitForTimeout(2000);
      await n.click(); await page.waitForTimeout(3000);
      const after = await current();
      r.steps.push(after);
      if (after === here) { r.failures.push(`Next on "${here}" did not move on: ${(await dlg.locator('[role=alert],[data-wizard-error]').allInnerTexts().catch(() => [])).join(' | ').slice(0, 300)}`); break; }
    }
    r.last = await current();
    if (!LAST.test(r.last)) r.failures.push(`the wizard stopped on "${r.last}", not "Review & build"`);
    await page.waitForTimeout(6000);
    const refused = dlg.locator('[data-source-refused]');
    r.refusalCount = await refused.count();
    r.refusalText = r.refusalCount ? (await refused.first().innerText()).trim() : '';
    r.accessButton = (await dlg.getByRole('button', { name: ACCESS, exact: true }).count()) > 0;
    // a person who cannot grant sees the Request Access action instead of the grant button; either is the access action.
    r.requestAccess = (await dlg.getByRole('button', { name: /^Request Access$/ }).count()) > 0;
    if (expectRefused) {
      if (r.refusalText !== REASON) r.failures.push(`refusal text is "${r.refusalText}"`);
      if (!r.accessButton && !r.requestAccess) r.failures.push(`no "${ACCESS}" button on the last step`);
    } else {
      if (r.refusalCount) r.failures.push(`refusal shown for a readable table: ${r.refusalText}`);
    }
  } catch (e) { r.failures.push(`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`); }
  r.shot = `shots/${id}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  const d = since(log, m);
  // the readiness count of the unreadable table answers 403 and the browser logs it; it is the one expected error.
  const expected = (s) => /403/.test(s) && /readiness/.test(s);
  r.consoleErrors = d.consoleErrors; r.pageErrors = d.pageErrors; r.badResponses = d.badResponses; r.failedRequests = d.failedRequests;
  r.expected403 = d.badResponses.filter(expected).length;
  const otherBad = d.badResponses.filter((s) => !(expectRefused && expected(s)));
  const otherConsole = d.consoleErrors.filter((s) => !(expectRefused && /status of 403/.test(s)));
  r.otherBad = otherBad; r.otherConsole = otherConsole;
  r.rag = !r.failures.length && !otherBad.length && !otherConsole.length && !d.pageErrors.length ? 'PASS' : 'FAIL';
  console.log(`${r.rag} ${id} steps=${r.steps.join(' > ')} refusal=${r.refusalCount} access=${r.accessButton} expected403=${r.expected403} otherConsole=${otherConsole.length} otherBad=${otherBad.join(',')} failures=${r.failures.join(' | ')}`);
  res.rows.push(r); res.save();
  await context.close();
}
await browser.close();
res.save();
