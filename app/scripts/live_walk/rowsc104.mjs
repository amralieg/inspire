// Row walks on a built MVP session (c104w00c1): REQ-101 failed build panel, REQ-133 published App, REQ-152 Ask panel on in the MVP App.
// Usage: --session <id> --vp desktop|laptop [--failed AI001UC002] [--ready AI001UC001] [--app-url <MVP App url>]
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const out = a.out;
if (!a.session) throw new Error('--session required');
const failedId = a.failed || 'AI001UC002';
const readyId = a.ready || 'AI001UC001';
const res = results(out, { walk: 'c104-rows', session: a.session });
const browser = await launch();
const { page, log, viewport, theme } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const meta = {};
async function row(id, title, fn) {
  const m = mark(log); const r = { id, title, viewport, theme }; const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, 1500);
  r.shot = `shots/${id}_${viewport}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  r.rag = r.error || r.consoleErrors.length || r.pageErrors.length || r.badResponses.length ? 'FAIL' : (r.rag || 'PASS');
  r.seconds = Math.round((Date.now() - t0) / 1000);
  res.rows.push(r); res.save();
  console.log(`${r.rag} ${id} ${viewport} err=${r.error || ''} cause=${r.cause || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
}
const bodyOf = async () => (await page.locator('body').innerText()).replace(/\n+/g, ' / ');
const openBuild = async (uc) => {
  await page.goto(`${APP}/#/build/${a.session}/${uc}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => !document.querySelector('[role=status], .animate-spin'), null, { timeout: 60000 }).catch(() => {});
  await settle(page, 8000);
};

await row('REQ-101_failed_build_panel', 'A failed build shows the plain reason and options', async () => {
  await openBuild(failedId);
  const body = await bodyOf();
  const btn = async (re) => (await page.getByRole('button', { name: re }).count()) > 0;
  const found = { tryAgain: await btn(/Try again/), changeChoices: await btn(/Change choices/), reason: /could not|not published|failed|reached the maximum/i.test(body) };
  meta.req101 = { found, text: body.slice(0, 900) };
  const missing = Object.entries(found).filter(([, v]) => !v).map(([k]) => k);
  return missing.length ? { rag: 'FAIL', cause: `missing: ${missing.join(', ')}`, seen: body.slice(0, 500) } : { seen: body.slice(0, 300) };
});
await row('REQ-133_app_published', 'A built MVP publishes its App', async () => {
  await openBuild(readyId);
  const body = await bodyOf();
  const link = page.locator('a:has-text("Open App"), button:has-text("Open App")').first();
  await link.waitFor({ state: 'visible', timeout: 90000 }).catch(() => {});
  const shown = await link.isVisible().catch(() => false);
  const href = (await link.getAttribute('href').catch(() => null)) || (await link.locator('xpath=ancestor-or-self::a').first().getAttribute('href').catch(() => null)) || (shown ? (a['app-url'] || 'button-no-href') : null);
  meta.openAppHref = href;
  if (!href) return { rag: 'FAIL', cause: 'no Open App link on the built use case', seen: body.slice(0, 400) };
  if (/not published/i.test(body)) return { rag: 'FAIL', cause: 'page says App not published', seen: body.slice(0, 400) };
  return { appHref: href };
});
await row('REQ-152_ask_panel_on', 'The MVP App Ask panel is on (not "Genie is off")', async () => {
  const url = a['app-url'] || meta.openAppHref;
  if (!url) return { rag: 'FAIL', cause: 'no MVP App url' };
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await settle(page, 15000);
  const body = await bodyOf();
  meta.req152 = body.slice(0, 700);
  const off = /Ask Genie is off|Genie Agent is not ready/i.test(body);
  const hasAsk = /\bAsk\b/i.test(body);
  const input = await page.locator('textarea, input[type=text], [contenteditable=true]').count();
  if (off) return { rag: 'FAIL', cause: 'Ask is off', seen: body.slice(0, 400) };
  if (!hasAsk || !input) return { rag: 'FAIL', cause: `Ask panel not found (ask text ${hasAsk}, inputs ${input})`, seen: body.slice(0, 400) };
  return { seen: body.slice(0, 200), inputs: input };
});
res.meta = meta; res.save();
await browser.close();
