// REQ-302 + REQ-300 on the delivered MVP App (WALK_APP = the MVP App). Usage: --vp desktop|laptop --out DIR
// R302: open a record from any page of the App; the drawer title reads "<action> for <record>" and [data-goal] starts "Your job is to" and contains "now look at this record".
// R300: record whether a Permission Required dialog [data-permission-dialog] appears on any page; when it does, Copy must carry only GRANT statements and the statement box must scroll.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'mvpapp-300-302' });
const browser = await launch();
for (const viewport of a.vp ? [a.vp] : ['desktop', 'laptop']) {
  const { page, log } = await openContext(browser, { viewport, theme: 'light' });
  const pushRow = (r) => { res.rows.push({ viewport, theme: 'light', ...r }); res.save(); console.log(`${r.rag} ${r.id} ${viewport} ${r.cause || ''}`); };
  const m0 = mark(log);
  await page.goto(`${APP}/`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 8000);
  console.log('ASSETS', (await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((e) => e.src.split('/').pop()))).join(' '));
  const pages = await page.evaluate(() => [...document.querySelectorAll('a[href^="#"], nav a, nav button')].map((e) => ({ t: e.innerText.trim().slice(0, 40), h: e.getAttribute('href') })).filter((x) => x.t));
  res.meta = { ...(res.meta || {}), [`pages_${viewport}`]: pages };
  let perm = 0, found = null, tried = [];
  const targets = [null, ...pages.map((p) => p.h).filter((h) => h && h.startsWith('#'))].slice(0, 12);
  for (const h of targets) {
    if (h) { await page.goto(`${APP}/${h}`, { waitUntil: 'domcontentloaded' }).catch(() => {}); await settle(page, 4000); }
    perm += await page.locator('[data-permission-dialog]').count();
    const row = page.locator('table tbody tr, [data-record], [data-row]').first();
    tried.push(`${h || 'home'}:${await row.count()}`);
    if (!found && await row.count()) {
      await row.click({ timeout: 5000 }).catch(() => {}); await page.waitForTimeout(2500);
      const dlg = page.locator('dialog[open]').first();
      if (await dlg.count()) {
        found = { page: h || 'home', label: await dlg.getAttribute('aria-label'), goal: await dlg.locator('[data-goal]').first().innerText().catch(() => ''), title: await dlg.locator('h1,h2,h3').first().innerText().catch(() => '') };
        await page.screenshot({ path: `${a.out}/shots/REQ-302_${viewport}.png` });
      }
    }
  }
  res.meta[`tried_${viewport}`] = tried;
  const fails = [];
  if (!found) fails.push('no record drawer opened on any page');
  else {
    if (!/ for /.test(found.label || found.title)) fails.push(`title not "<action> for <record>": ${found.label || found.title}`);
    if (!/^Your job is to/.test(found.goal)) fails.push(`goal line missing/wrong: "${found.goal.slice(0, 120)}"`);
    if (!/now look at this record/.test(found.goal)) fails.push('goal does not say "now look at this record"');
  }
  res.meta[`drawer_${viewport}`] = found;
  const l = since(log, m0);
  pushRow({ id: 'REQ-302_record_drawer', rag: fails.length ? 'FAIL' : 'PASS', cause: fails.join('; '), shot: `shots/REQ-302_${viewport}.png`, ...l });
  await page.screenshot({ path: `${a.out}/shots/REQ-300_${viewport}.png` });
  pushRow({ id: 'REQ-300_permission_dialog', rag: perm ? 'AMBER' : 'NOT-RUN', cause: perm ? `dialog seen ${perm}x, copy text not asserted` : 'no Permission Required dialog appears on a healthy App (needs a refused grant); shipped behaviour covered by dev tests permissionCopy/req300', shot: `shots/REQ-300_${viewport}.png`, ...l });
}
await browser.close();
res.save();
