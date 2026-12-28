import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const res = results(a.out, { walk: 'walk072', app: APP });
const MODES = ['Explore', 'Ask', 'Scenarios', 'Plan', 'Review', 'Performance', 'Accuracy', 'Re-solve'];
const SECTIONS = ['work', 'dashboard', 'plan', 'performance', 'runs', 'alerts', 'settings'];
const browser = await launch();
for (const viewport of a.vp ? [a.vp] : ['desktop', 'laptop']) {
  for (const dir of ['ltr', 'rtl']) {
    const { page, log } = await openContext(browser, { viewport, theme: 'light' });
    await page.goto(`${APP}/`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await settle(page, 8000);
    const pid = (page.url().match(/#\/([^/?]+)/) || [])[1];
    await page.evaluate((d) => { document.documentElement.dir = d; }, dir);
    for (const section of pid ? SECTIONS : []) {
      const m = mark(log);
      const r = { id: `REQ-072_${section}_${dir}_${viewport}`, title: `${section} renders in ${dir}`, viewport, shot: `shots/REQ-072_${section}_${dir}_${viewport}.png` };
      try {
        await page.goto(`${APP}/#/${pid}/${section}`, { waitUntil: 'domcontentloaded' });
        await settle(page, 4500);
        const text = await page.locator('body').innerText();
        r.modesSeen = MODES.filter((x) => new RegExp(`\\b${x}\\b`, 'i').test(text));
        r.columns = await page.locator('thead th, [role=columnheader]').count();
        r.empty = text.trim().length < 40;
      } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
      await page.screenshot({ path: `${a.out}/${r.shot}` }).catch(() => {});
      Object.assign(r, since(log, m));
      r.rag = r.error || r.empty || r.consoleErrors.length || r.pageErrors.length || r.badResponses.length ? 'FAIL' : 'PASS';
      res.rows.push(r); res.save();
      console.log(`${r.rag} ${r.id} modes=${(r.modesSeen || []).join(',')} cols=${r.columns}`);
    }
    if (!pid) { res.rows.push({ id: `REQ-072_nopage_${dir}_${viewport}`, rag: 'BLOCKED', cause: 'no published MVP App page id in the URL' }); res.save(); }
    await page.context().close();
  }
}
await browser.close();
