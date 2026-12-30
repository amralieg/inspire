// REQ-196 network-change walk: block every JS asset of the App at the network level, load once, expect one automatic reload, then the
// message with a Reload button (never a blank page); unblock, click Reload, expect the app to render. Aborted-request errors are the cause, not product errors.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
import { plural } from '../../frontend/src/lib/plural.js';
const a = args(); const out = a.out; const res = results(out, { walk: 'c129w1-net' });
const browser = await launch(); let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const r = { id: 'REQ-196', viewport, rag: 'PASS', checks: [] };
  try {
    let blocked = 0; let loads = 0;
    page.on('framenavigated', (f) => { if (f === page.mainFrame()) loads += 1; });
    await page.route(/\/assets\/.*\.js/, (route) => { blocked += 1; return route.abort('connectionaborted'); });
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
    const msg = page.locator('[data-boot-guard=network]');
    await msg.waitFor({ state: 'visible', timeout: 60000 });
    r.checks.push(`message shown after ${plural(loads, 'navigation')}, ${plural(blocked, 'blocked asset request')}`);
    const text = await msg.innerText(); r.message = text.replace(/\s+/g, ' ');
    if (!/could not finish loading/.test(text)) throw new Error(`message text unexpected: ${r.message}`);
    if (!(await msg.getByRole('button', { name: 'Reload' }).isVisible())) throw new Error('no Reload button');
    if (loads < 2) throw new Error(`no automatic reload before the message (navigations: ${loads})`);
    await page.screenshot({ path: `${out}/shots/REQ-196_blocked_${viewport}.png` });
    await page.unroute(/\/assets\/.*\.js/);
    await msg.getByRole('button', { name: 'Reload' }).click(); await settle(page, 4000);
    await page.getByRole('button', { name: 'Get Started' }).first().waitFor({ state: 'visible', timeout: 30000 });
    r.checks.push('after unblocking, Reload brought the app back (Get Started visible)');
  } catch (e) { r.rag = 'FAIL'; r.error = String(e.message).split('\n')[0].slice(0, 300); }
  r.shot = `shots/REQ-196_${viewport}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
  r.consoleErrorsNotAborted = log.consoleErrors.filter((t) => !/ERR_CONNECTION_ABORTED|Failed to load resource/.test(t));
  r.pageErrors = log.pageErrors.filter((t) => !/ERR_CONNECTION_ABORTED/.test(t));
  if (r.consoleErrorsNotAborted.length || r.pageErrors.length) r.rag = 'FAIL';
  if (r.rag !== 'PASS') red++;
  console.log(r.rag, r.id, viewport, r.error || '', r.checks.join('; '));
  res.rows.push(r); res.save(); await context.close();
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
