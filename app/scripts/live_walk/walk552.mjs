// REQ-552 (superseded by REQ-780): the ROI box next to the Inspire value is gone from Review and Settings.
// Usage: --session <id>. Both viewports (1440x900, 1280x800); one screenshot per viewport named REQ-552_<viewport>; any console error, page error or 4xx/5xx is FAIL.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const session = a.session;
if (!session) throw new Error('--session required');
const res = results(out, { walk: 'walk552', session });
const browser = await launch();
const ROI = /\bROI\b|return on investment|expected return/i;
for (const vp of ['desktop', 'laptop']) {
  const { page, log } = await openContext(browser, { viewport: vp, theme: 'light' });
  const r = { id: `REQ-552_${vp}`, viewport: vp, failures: [], seen: [] };
  const m = mark(log);
  try {
    for (const name of ['review', 'settings']) {
      if (name === 'review') { await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000); }
      else {
        const b = page.getByRole('button', { name: /settings/i }).first();
        if (!(await b.count())) { r.seen.push('settings: no Settings button on this page'); continue; }
        await b.click(); await settle(page, 3000);
      }
      const body = await page.locator('body').innerText();
      r.seen.push(`${name}: ${body.length} chars, value text ${/value/i.test(body)}, roi hit ${ROI.test(body)}`);
      if (body.length < 200) r.failures.push(`${name}: page did not render (${body.length} chars)`);
      if (ROI.test(body)) r.failures.push(`${name}: an ROI box or text is shown`);
      if (await page.locator('[data-roi-box],[data-testid*=roi i]').count()) r.failures.push(`${name}: ROI element present`);
      if (name === 'review') r.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    }
  } catch (e) { r.failures.push(String(e.message).split('\n')[0].slice(0, 200)); }
  r.shot = `shots/REQ-552_${vp}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
  Object.assign(r, since(log, m));
  r.rag = r.failures.length || r.consoleErrors.length || r.pageErrors.length || r.badResponses.length ? 'FAIL' : 'PASS';
  res.rows.push(r); res.save();
  console.log(r.rag, r.id, JSON.stringify(r.seen), r.failures.join('; '), 'bad=', r.badResponses.join(','));
}
await browser.close();
