// REQ-627 walk: one go/inspire icon app-wide: /favicon.svg served, index link rel=icon and title, header logo loaded; both viewports.
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const res = results(out, { walk: 'req627' });
const browser = await launch();
let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const id = `REQ-627_${viewport}`;
  const row = { id, viewport, vp: VIEWPORTS[viewport] };
  try {
    const m = mark(log);
    const resp = await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    row.status = resp?.status();
    await settle(page, 3000);
    row.title = await page.title();
    row.iconLinks = await page.evaluate(() => [...document.querySelectorAll('link[rel~=icon]')].map((l) => l.getAttribute('href') + '|' + (l.getAttribute('type') || '')));
    row.logos = await page.evaluate(() => [...document.querySelectorAll('header img, img')].filter((i) => i.offsetParent !== null)
      .map((i) => ({ alt: i.alt, src: i.getAttribute('src'), w: i.naturalWidth })));
    const fav = await page.request.get(APP + '/favicon.svg');
    row.favStatus = fav.status();
    row.favType = fav.headers()['content-type'];
    const body = await fav.text();
    row.favHasName = /go\/inspire|inspire/i.test(body);
    row.favBytes = body.length;
    await page.screenshot({ path: `${out}/shots/REQ-627_${viewport}.png` });
    row.shot = `shots/REQ-627_${viewport}.png`;
    Object.assign(row, since(log, m));
  } catch (e) { row.error = String(e.message).slice(0, 300); Object.assign(row, log); }
  const ok = !row.error && row.status === 200 && row.favStatus === 200 && /svg/.test(row.favType || '') && row.favHasName
    && row.iconLinks.some((l) => l.includes('favicon.svg')) && /inspire/i.test(row.title || '')
    && row.logos.some((l) => /inspire/i.test(l.alt) && l.w > 0)
    && !row.consoleErrors.length && !row.pageErrors.length && !row.badResponses.length;
  row.rag = ok ? 'PASS' : 'FAIL';
  if (!ok) red++;
  console.log(row.rag, id, JSON.stringify({ t: row.title, icons: row.iconLinks, logos: row.logos, fav: [row.favStatus, row.favType], c: row.consoleErrors, p: row.pageErrors, b: row.badResponses, e: row.error }));
  res.rows.push(row);
  await context.close();
}
await browser.close();
res.save();
process.exit(red ? 1 : 0);
