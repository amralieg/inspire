// REQ-457a: the Build wizard's first step asks "How should I build the App?", Standard is the default (What, Look, Build). Never presses Build.
// Usage: [--session <id>] (a real session: the read-only demo has no Build MVP button) | [--demo nyctaxi] [--vps desktop,laptop]. Rows R457a_<check>_<viewport>.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const demo = a.demo || 'nyctaxi';
const res = results(a.out, { walk: 'walk457a', demo });
const browser = await launch();
for (const vp of String(a.vps || 'desktop,laptop').split(',')) {
  const { page, log, context } = await openContext(browser, { viewport: vp, theme: 'light' });
  const row = async (id, m, ok, evidence) => {
    const d = since(log, m); const bad = d.consoleErrors.length + d.pageErrors.length + d.badResponses.length + d.failedRequests.length;
    await page.screenshot({ path: `${a.out}/shots/R457a_${id}_${vp}.png` }).catch(() => {});
    res.rows.push({ id: `R457a_${id}_${vp}`, verdict: ok && !bad ? 'PASS' : 'FAIL', evidence, ...d }); res.save();
    console.log(id, vp, ok && !bad ? 'PASS' : 'FAIL', evidence, bad ? JSON.stringify(d).slice(0, 300) : '');
  };
  let m = mark(log);
  await page.goto(`${APP}/#/${a.session ? `build/${a.session}` : `demo/${demo}/build`}`, { waitUntil: 'domcontentloaded' }); await settle(page, 8000);
  const btn = page.getByRole('button', { name: /^((Re)?build MVP|Change choices and build again)/i }).first();
  const found = await btn.waitFor({ timeout: 30000 }).then(() => true, () => false);
  await row('open_build', m, found, `Build MVP button ${found ? 'shown' : 'missing'}`);
  if (found) {
    m = mark(log); await btn.click(); const dlg = page.locator('[role=dialog]');
    await dlg.waitFor({ state: 'visible', timeout: 30000 }).catch(() => {}); await settle(page, 2000);
    const head = await page.getByRole('heading', { name: 'How should I build the App?', exact: true }).count();
    const std = await page.locator('[data-build-choice="standard"] input').isChecked().catch(() => false);
    const adv = await page.locator('[data-build-choice="advanced"] input').isChecked().catch(() => true);
    const steps = await page.locator('[data-wizard-header]').first().innerText().catch(() => '');
    const labelsOk = (t) => ['How to build', 'What', 'Look', 'Build'].every((x) => t.includes(x)) && !/Measure/.test(t);
    const stepsOk = !/Measure/.test(steps); // REQ-166 (D-AMR-02): no step label shows until the spec and table are known, so the labels are checked once Next has opened What
    const next = await page.getByRole('button', { name: 'Next', exact: true }).getAttribute('class').catch(() => '');
    await row('first_step', m, head === 1 && std && !adv && stepsOk, `heading ${head}, standard checked ${std}, advanced checked ${adv}, steps "${steps.replace(/\s+/g, ' ').slice(0, 80)}", next primary ${/primary/.test(next || '')}`);
    for (const want of ['What', 'Look', 'Build']) {
      m = mark(log); await page.getByRole('button', { name: 'Next', exact: true }).click().catch(() => {}); await page.locator('[data-wizard-header] [aria-current="step"]').filter({ hasText: want }).first().waitFor({ timeout: 15000 }).catch(() => {}); await settle(page, 1000);
      const cur = (await page.locator('[data-wizard-header] [aria-current="step"]').innerText().catch(() => '')).trim();
      const bar = await page.locator('[data-wizard-header]').first().innerText().catch(() => '');
      await row(`step_${want}`, m, cur.includes(want) && (want !== 'What' || labelsOk(bar)), `current step "${cur}"${want === 'What' ? `, labels "${bar.replace(/\s+/g, ' ').slice(-90)}"` : ''}`);
    }
  }
  await context.close();
}
res.save(); await browser.close();
