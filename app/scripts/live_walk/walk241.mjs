// REQ-241 live walk: after a keep-previous publish the Build page names the earlier version Live and the newest build's App the Side App (not live yet).
// Usage: walk241.mjs <name> -- --session ID --phase build|vibe|check [--uc-title TEXT] [--app-name NAME] [--vp desktop|laptop]
// build: Review list, first Build MVP, step the wizard, name the App, press the final button (REQ-1088: never waits on the build).
// vibe: Build page of the built use case, Add or change features, one vibe, choose "Keep vN live", Rebuild (never waits on the build).
// check: Build page at 1440x900 and 1280x800: a "Live: vN" line and a "Side App: vM (not live yet)" line with M > N, no console errors, no 4xx/5xx.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
if (!a.session) throw new Error('--session required');
const phase = a.phase || 'check';
const res = results(a.out, { walk: 'REQ-241', session: a.session, phase });
const FINAL = /All Good, Build it Now/;
const START = /^(Re)?build MVP/i;
const VIBE = 'Add a bar chart of total amount by category on the App screen, and a filter on category';
const meta = {};
const browser = await launch();
const viewports = a.vp ? [a.vp] : phase === 'check' ? ['desktop', 'laptop'] : ['desktop'];

for (const vp of viewports) {
  const { page, log, viewport } = await openContext(browser, { viewport: vp, theme: 'light' });
  const m = mark(log);
  const row = { id: `REQ-241_${phase}_${viewport}`, viewport, title: `keep-previous ${phase}` };
  const fails = [];
  const dlg = page.locator('[role=dialog]');
  const posts = [];
  page.on('response', (r) => { const p = new URL(r.url()).pathname; if (/\/api\/inspire\/implement\/(plan|submit)$/.test(p) && r.request().method() === 'POST') posts.push(`${p.split('/').pop()}:${r.status()}`); });
  const body = async () => (await page.locator('body').innerText()).replace(/\n+/g, ' / ');
  try {
    if (phase === 'build') {
      const myName = a['app-name'] || `inspire-c98-g241-uc`;
      await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
      meta.asset = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((e) => e.src.split('/').pop()).join(' '));
      const start = page.getByRole('button', { name: START }).first();
      await start.waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
      if (!(await start.isVisible().catch(() => false))) throw new Error(`no Build MVP button; buttons: ${(await page.getByRole('button').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()).slice(0, 25).join(' | ')}`);
      await start.click(); await dlg.waitFor({ state: 'visible', timeout: 30000 });
      let reached = 'gave-up';
      for (let k = 0; k < 16; k++) {
        if (await dlg.getByRole('button', { name: FINAL }).count()) { reached = 'final'; break; }
        if (await dlg.getByText(/is not one go\/inspire built that you can open/).count()) await dlg.getByRole('radio', { name: /Create a new App/ }).first().check().catch(() => dlg.getByText('Create a new App').first().click());
        const nm = dlg.getByLabel('App name').first();
        if (await nm.count() && (await nm.inputValue().catch(() => '')) !== myName) { await nm.fill(myName); await page.waitForTimeout(1500); }
        const n = dlg.getByRole('button', { name: /^Next/ });
        for (let w = 0; w < 40 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(2000);
        if (!(await n.count())) { reached = 'no-next'; break; }
        await n.first().click(); await page.waitForTimeout(3000);
      }
      meta.reached = reached;
      if (reached !== 'final') throw new Error(`wizard did not reach the final button (${reached}): ${(await dlg.innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 400)}`);
      await dlg.getByRole('button', { name: FINAL }).first().click();
      for (let w = 0; w < 30 && !posts.some((p) => /^submit:2/.test(p)); w++) await page.waitForTimeout(2000);
      if (!posts.some((p) => /^submit:2/.test(p))) fails.push(`build not accepted: ${posts.join(',')}`);
      await page.waitForTimeout(4000);
    } else if (phase === 'vibe') {
      await page.goto(`${APP}/#/build/${a.session}/${a['uc-id'] || ''}`.replace(/\/$/, ''), { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
      if (a['uc-title']) { await page.getByRole('button', { name: new RegExp(a['uc-title']) }).first().click(); await settle(page, 3000); }
      await page.getByRole('button', { name: /Add or change features/ }).first().click();
      await dlg.waitFor({ state: 'visible', timeout: 30000 });
      await dlg.locator('textarea').first().fill(VIBE);
      await dlg.getByRole('button', { name: /Add vibe/ }).click(); await settle(page, 1500);
      const keep = dlg.getByText(/^Keep v\d+ live/).first();
      meta.keepChoice = await dlg.locator('[data-vibe-previous]').innerText().catch(() => '');
      if (await keep.count()) await keep.click(); else fails.push('no "Keep vN live" choice in the vibe dialog');
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${a.out}/shots/REQ-241_vibe_choice_${viewport}.png` }).catch(() => {});
      await dlg.locator('[data-rebuild]').click();
      for (let w = 0; w < 30 && !posts.some((p) => /^submit:2/.test(p)); w++) await page.waitForTimeout(2000);
      if (!posts.some((p) => /^submit:2/.test(p))) fails.push(`keep-previous rebuild not accepted: ${posts.join(',')}`);
      await page.waitForTimeout(4000);
    } else {
      await page.goto(`${APP}/#/build/${a.session}${a['uc-id'] ? '/' + a['uc-id'] : ''}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForFunction(() => !document.querySelector('[role=status], .animate-spin'), null, { timeout: 90000 }).catch(() => {});
      await settle(page, 4000);
      if (a['uc-title']) { await page.getByRole('button', { name: new RegExp(a['uc-title']) }).first().click().catch(() => {}); await settle(page, 3000); }
      const t = await body();
      meta[`${viewport}_text`] = t.slice(0, 1200);
      const live = /Live: v(\d+)/.exec(t); const side = /Side App: v(\d+) \(not live yet\)/.exec(t);
      meta[`${viewport}_live`] = live?.[1]; meta[`${viewport}_side`] = side?.[1];
      if (!live) fails.push('no "Live: vN" line on the Build page');
      if (!side) fails.push('no "Side App: vM (not live yet)" line on the Build page');
      if (live && side && !(Number(side[1]) > Number(live[1]))) fails.push(`side v${side[1]} is not newer than live v${live[1]}`);
    }
  } catch (e) { fails.push(`harness: ${String(e.message).split('\n')[0].slice(0, 400)}`); }
  row.shot = `shots/REQ-241_${phase}_${viewport}.png`;
  await page.screenshot({ path: `${a.out}/${row.shot}` }).catch(() => {});
  Object.assign(row, since(log, m));
  row.posts = posts; row.failures = fails;
  row.rag = !fails.length && !row.consoleErrors.length && !row.pageErrors.length && !row.badResponses.length ? 'PASS' : 'FAIL';
  res.rows.push(row); res.meta = meta; res.save();
  console.log(row.rag, row.id, fails.join(' | '));
  await page.context().close();
}
res.meta = meta; res.save();
await browser.close();
