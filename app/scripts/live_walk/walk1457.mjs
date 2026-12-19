// REQ-1457 live walk: Build MVP with an alert recipient who is not a workspace user is refused before the build starts, naming only that address; with it removed the build starts.
// Usage: --session ID --bad-email ADDR (a made-up address that is not a workspace user) --good-email ADDR (a real workspace user) [--vp desktop|laptop] [--start: after the refusal, remove the bad address and start the build].
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
for (const k of ['session', 'bad-email', 'good-email']) if (!a[k]) throw new Error(`--${k} required`);
const bad = String(a['bad-email']); const good = String(a['good-email']);
const out = a.out;
const res = results(out, { walk: 'REQ-1457', session: a.session });
const meta = { session: a.session };
const appName = (vp) => `inspire-w1457b-${vp === 'desktop' ? 'd' : 'l'}${Math.floor(Date.now() / 1000)}`; // a unique name: the wizard default is taken by another App
const FINAL = /All Good, Build it Now/;
const START = /^(Re)?build MVP/i;
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const sentence = (email) => `${email} is not a user of this workspace, and an alert emails only workspace users; change the alert recipients`;

const browser = await launch();
const viewports = a.vp ? [a.vp] : ['laptop', 'desktop'];
for (const vp of viewports) {
  const { page, log, viewport } = await openContext(browser, { viewport: vp, theme: 'light' });
  const m = mark(log); const t0 = Date.now();
  const posts = []; // every plan and submit answer: status and method
  const myName = appName(vp); meta[`${viewport}_appName`] = myName;
  page.on('response', async (r) => { const p = new URL(r.url()).pathname; if (/\/api\/inspire\/implement\/(plan|submit)$/.test(p) && r.request().method() === 'POST') { posts.push(`${p.split('/').pop()}:${r.status()}`); if (r.status() < 300) meta[`${viewport}_${p.split('/').pop()}_body`] = (await r.text().catch(() => '')).slice(0, 400); } });
  const row = { id: `REQ-1457_${viewport}`, viewport, title: 'alert recipient who is not a workspace user is refused before the build starts' };
  const fails = [];
  const dlg = page.locator('[role=dialog]');
  const alertsText = async () => (await dlg.locator('[role=alert]').allInnerTexts()).join(' | ').replace(/\s+/g, ' ');
  const setRecipients = async (value) => {
    const box = dlg.getByRole('checkbox', { name: /^Alert\b/ }).first();
    if (await box.count() && !(await box.isChecked().catch(() => true))) { await box.check().catch(() => box.click()); await page.waitForTimeout(1000); }
    const mail = dlg.getByLabel(/Email recipients/).first();
    if (!(await mail.count())) return false;
    await mail.fill(value); await mail.press('Enter').catch(() => {}); await page.waitForTimeout(500);
    return true;
  };
  // Step the wizard with Next until the final button; stop early if an alert already carries the refusal.
  const toFinal = async (value) => {
    for (let k = 0; k < 16; k++) {
      if (await dlg.getByRole('button', { name: FINAL }).count()) return 'final';
      const gone = dlg.getByText(/is not one go\/inspire built that you can open/);
      if (await gone.count()) { await dlg.getByRole('radio', { name: /Create a new App/ }).first().check().catch(() => dlg.getByText('Create a new App').first().click()); await page.waitForTimeout(1500); }
      const nm = dlg.getByLabel('App name').first();
      if (await nm.count() && (await nm.inputValue().catch(() => '')) !== myName) { await nm.fill(myName); await page.waitForTimeout(1500); }
      if (await setRecipients(value)) meta.recipientsSetAt = meta.recipientsSetAt || k;
      const n = dlg.getByRole('button', { name: /^Next/ });
      for (let w = 0; w < 40 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(2000);
      // The wizard re-plans after a change: wait for a Next or the final button before giving up.
      for (let w = 0; w < 20 && !(await n.count()) && !(await dlg.getByRole('button', { name: FINAL }).count()); w++) await page.waitForTimeout(1500);
      if (await dlg.getByRole('button', { name: FINAL }).count()) return 'final';
      if (!(await n.count())) return 'no-next';
      await n.first().click(); await page.waitForTimeout(3000);
      if (/is not a user of this workspace|are not users of this workspace/.test(await alertsText())) return 'refused-at-next';
    }
    return 'gave-up';
  };
  try {
    await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    const asset = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((e) => e.src.split('/').pop()).join(' '));
    meta.asset = asset; note(`asset ${asset}`);
    const startBtn = page.getByRole('button', { name: START }).first();
    await startBtn.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
    if (!(await startBtn.isVisible().catch(() => false))) {
      const labels = (await page.getByRole('button').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
      const existing = labels.find((t) => /^(Building…|Open MVP)$/.test(t));
      fails.push(existing ? `BLOCKED-by-existing-build: the use case row reads "${existing}", not a Build MVP button` : 'the Build MVP button is not on the page');
      throw new Error('no-start-button');
    }
    await page.getByRole('button', { name: START }).first().click();
    await dlg.waitFor({ state: 'visible', timeout: 30000 });
    const where = await toFinal(`${bad}, ${good}`);
    meta[`${viewport}_reached`] = where; note(`${viewport}: reached ${where}`);
    if (where === 'final') {
      const before = posts.filter((p) => p.startsWith('submit')).length;
      await dlg.getByRole('button', { name: FINAL }).first().click();
      await page.waitForTimeout(8000);
      if (posts.filter((p) => p.startsWith('submit')).length > before + 0 && !posts.some((p) => p === 'submit:400')) fails.push(`a submit was accepted: ${posts.join(',')}`);
    }
    const shown = await alertsText();
    meta[`${viewport}_alert`] = shown.slice(0, 500);
    const want = sentence(bad);
    if (!shown.includes(want)) fails.push(`the page does not show "${want}"; alerts: ${shown.slice(0, 300)}`);
    if (shown.includes(good)) fails.push('the refusal names the real workspace user too');
    if (posts.some((p) => /^submit:2/.test(p))) fails.push(`a build was submitted: ${posts.join(',')}`);
    row.shot = `shots/REQ-1457_${viewport}.png`;
    await page.screenshot({ path: `${out}/${row.shot}` });
    if (a.start || (!a.vp && vp === 'desktop')) {
      // Remove the made-up address, then the same wizard must start the build.
      // The recipients field is on an earlier step than the final button: step Back to it (the refusal leaves the wizard on the last step).
      for (let k = 0; k < 8 && !(await dlg.getByLabel(/Email recipients/).count()); k++) {
        const back = dlg.getByRole('button', { name: /Back/ }).first();
        if (!(await back.count()) || await back.isDisabled().catch(() => true)) break;
        await back.click(); await page.waitForTimeout(1500);
      }
      meta[`${viewport}_recipientsFound`] = Boolean(await dlg.getByLabel(/Email recipients/).count());
      await setRecipients(good);
      const n = await toFinal(good); meta[`${viewport}_reached_after_removal`] = n;
      if (n !== 'final') fails.push(`after removing the address the wizard did not reach the final button (${n}); alerts: ${(await alertsText()).slice(0, 200)}`);
      else {
        await dlg.getByRole('button', { name: FINAL }).first().click();
        for (let w = 0; w < 30 && !posts.some((p) => /^submit:2/.test(p)); w++) await page.waitForTimeout(2000);
        if (!posts.some((p) => /^submit:2/.test(p))) fails.push(`the build did not start after removal: ${posts.join(',')}; alerts: ${(await alertsText()).slice(0, 200)}`);
        await page.waitForTimeout(4000);
        await page.screenshot({ path: `${out}/shots/REQ-1457_${viewport}_starts.png` });
        meta.started = true;
      }
    }
  } catch (e) { fails.push(`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`); await page.screenshot({ path: `${out}/shots/REQ-1457_${viewport}_error.png` }).catch(() => {}); }
  Object.assign(row, since(log, m));
  // The refusal is a 400 on plan or submit; any other 4xx/5xx or console error is a failure.
  const stray = row.badResponses.filter((b) => !/^400 POST \/api\/inspire\/implement\/(plan|submit)$/.test(b));
  const console400 = row.consoleErrors.filter((c) => !/status of 400/.test(c));
  row.posts = posts; row.failures = fails; row.expected400 = row.badResponses.length - stray.length;
  row.rag = !fails.length && !stray.length && !console400.length && !row.pageErrors.length ? 'PASS' : 'FAIL';
  row.seconds = Math.round((Date.now() - t0) / 1000);
  res.rows.push(row); res.meta = meta; res.save();
  note(`${row.rag} ${row.id} posts=${posts.join(',')} stray=${stray.join(',')} console=${row.consoleErrors.length} fails=${fails.join(' | ')}`);
  await page.context().close();
}
res.meta = meta; res.save();
await browser.close();
