// REQ-554: once a use case is built on the open run, the header shows one dismissible, non-modal line naming the next best unbuilt use case; a dismissal is remembered on reload.
// Usage: --session <id> --expect-next "<title of the highest valued unbuilt use case, from SQL>". Both viewports; one screenshot per viewport named REQ-554_<viewport>.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const session = a.session;
const expectNext = a['expect-next'];
if (!session || !expectNext) throw new Error('--session and --expect-next required');
const res = results(out, { walk: 'walk554', session, expectNext });
const browser = await launch();
for (const vp of ['desktop', 'laptop']) {
  const { page, log } = await openContext(browser, { viewport: vp, theme: 'light' });
  const r = { id: `REQ-554_${vp}`, viewport: vp, failures: [] };
  const m = mark(log);
  const nudge = page.locator('[data-next-build-nudge]');
  try {
    await page.goto(`${APP}/#/build/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await nudge.first().waitFor({ state: 'visible', timeout: 60000 }).catch(() => r.failures.push('nudge not shown'));
    r.text = ((await nudge.count()) ? await nudge.first().innerText() : '').replace(/\s+/g, ' ').trim();
    if (!r.text.includes(expectNext)) r.failures.push(`nudge names "${r.text}", SQL says "${expectNext}"`);
    if (await page.locator('[role=dialog]:visible').count()) r.failures.push('a modal is open');
    r.shot = `shots/REQ-554_${vp}.png`;
    await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
    await page.locator('[data-next-build-dismiss]').first().click();
    await settle(page, 1000);
    if (await nudge.count()) r.failures.push('nudge still shown after Dismiss');
    await page.reload({ waitUntil: 'domcontentloaded' }); await settle(page, 6000);
    if (await nudge.count()) r.failures.push('dismissal not remembered after reload');
  } catch (e) { r.failures.push(String(e.message).split('\n')[0].slice(0, 200)); }
  Object.assign(r, since(log, m));
  r.rag = r.failures.length || r.consoleErrors.length || r.pageErrors.length || r.badResponses.length ? 'FAIL' : 'PASS';
  res.rows.push(r); res.save();
  console.log(r.rag, r.id, r.text, r.failures.join('; '), 'bad=', r.badResponses.join(','));
}
await browser.close();
