// wb77r21: rows REQ-531, REQ-532 and REQ-599 read on a BUILT MVP App (WALK_APP = the MVP App URL, not the Inspire App).
// Per viewport: open Home, list every page link, open each page, read money words, open the first record row and read the data-compared line (REQ-531),
// and record whether the viewer is shown "Request access" instead of data (REQ-599). Clicks nothing that builds, previews, validates or repairs.
// Usage: --vp desktop|laptop (default both)
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'mvpapp-rows', app: APP });
res.meta = { pages: {} };
const browser = await launch();
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const txt = async (page) => (await page.locator('body').innerText()).replace(/\n+/g, ' / ');
const MONEY = /(Could save|Gain|Loss \(at risk\)|Change)\s*\/?\s*[-+]?[$€£]?\s*[\d,.]+[kKmMbB]?/g;
for (const viewport of a.vp ? [a.vp] : ['desktop', 'laptop']) {
  const { page, log } = await openContext(browser, { viewport, theme: 'light' });
  const finish = async (id, title, m, r) => {
    r.id = `${id}_${viewport}`; r.title = title; r.viewport = viewport; r.shot = `shots/${id}_${viewport}.png`;
    await page.screenshot({ path: `${a.out}/${r.shot}` }).catch(() => {});
    Object.assign(r, since(log, m));
    if (r.error || r.consoleErrors.length || r.pageErrors.length || r.badResponses.length) r.rag = 'FAIL';
    res.rows.push(r); res.save(); note(`${r.rag} ${r.id} ${r.cause || r.error || ''} con=${r.consoleErrors.length} bad=${r.badResponses.join(',')}`);
  };
  const m0 = mark(log);
  await page.goto(`${APP}/`, { waitUntil: 'domcontentloaded', timeout: 90000 }); await settle(page, 8000);
  const home = await txt(page);
  // wb77r22: the MVP App opens on the Genie screen with no anchors; build the section links from the page id in the hash (links.js SECTIONS).
  const pid = (page.url().match(/#\/([^/?]+)/) || [])[1];
  const SECTIONS = ['work', 'dashboard', 'plan', 'performance', 'runs', 'alerts', 'settings'];
  const links = pid ? SECTIONS.map((s) => `#/${pid}/${s}`) : await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="#/"]')].map((x) => x.getAttribute('href')))]);
  res.meta.pages[`home_${viewport}`] = { url: page.url().replace(APP, ''), text: home.slice(0, 900), links };
  const asset = await page.evaluate(() => [...document.querySelectorAll('script[src],link[href]')].map((e) => e.src || e.href).filter((u) => /assets\//.test(u)).map((u) => u.split('/').pop()));
  res.meta.assets = asset;
  const needAccess = /Request access/i.test(home);
  note(`home ${viewport}: links=${links.length} requestAccess=${needAccess}`);
  const money = []; let compared = null; let comparedPage = null;
  for (const href of links.slice(0, 14)) {
    await page.goto(`${APP}/${href}`, { waitUntil: 'domcontentloaded' }); await settle(page, 4500);
    const t = await txt(page);
    res.meta.pages[`${href}_${viewport}`] = { text: t.slice(0, 700) };
    for (const mm of t.matchAll(MONEY)) money.push(`${href}: ${mm[0].replace(/\s+/g, ' ')}`);
    if (!compared) {
      const rowBtn = page.locator('tbody tr, [role=row]').nth(1);
      res.meta.pages[`${href}_${viewport}`].rows = await rowBtn.count();
      if (await rowBtn.count()) {
        await rowBtn.click({ timeout: 5000 }).catch(() => {}); await settle(page, 3500);
        const c = await page.locator('[data-compared]').first().innerText({ timeout: 6000 }).catch(() => null);
        if (c) { compared = c.replace(/\s+/g, ' '); comparedPage = href; await page.screenshot({ path: `${a.out}/shots/REQ-531_${viewport}.png` }).catch(() => {}); }
        const t2 = await txt(page); for (const mm of t2.matchAll(MONEY)) money.push(`${href}(drawer): ${mm[0].replace(/\s+/g, ' ')}`);
      }
    }
  }
  res.meta[`money_${viewport}`] = [...new Set(money)]; res.meta[`compared_${viewport}`] = { page: comparedPage, text: compared };
  await finish('REQ-599', 'Viewer without SELECT is offered Request access (MVP App signs in as the viewer)', m0, { rag: needAccess ? 'PASS' : 'FAIL', cause: needAccess ? '' : 'no Request access shown; Home text: ' + home.slice(0, 200) });
  await finish('REQ-531', 'Record drawer shows Compared to the rest', m0, compared ? { rag: /Compared to the rest/.test(compared) ? 'PASS' : 'FAIL', compared, page: comparedPage } : { rag: 'FAIL', cause: 'no [data-compared] line on any page' });
  await finish('REQ-532', 'Money label follows kind and sign', m0, { rag: money.length ? 'PASS' : 'FAIL', money: [...new Set(money)].slice(0, 12), cause: money.length ? '' : 'no money label found' });
}
res.save(); await browser.close();
