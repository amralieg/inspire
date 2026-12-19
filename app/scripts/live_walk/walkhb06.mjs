// REQ-402 / REQ-403: a build with a Grouping (a column of the table, and a column of a joined table) goes through the wizard to the start of the build.
// Usage: walkhb06.mjs <name> -- --session <id> --ucs UC1,UC2 --vp desktop|laptop [--submit]
// Opens each use case's Build wizard (Advanced), reaches Data groups, picks a Grouping choice that is not "all" (a joined qualified column first),
// goes on to the last step; with --submit it clicks Build it Now and records the answer (never waits on the run, REQ-1088). The row is FAIL on any console error or 4xx/5xx.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const res = results(a.out, { walk: 'hb06', session: a.session });
const browser = await launch();
const { page, log, viewport, theme } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const served = await page.goto(`${APP}/`, { waitUntil: 'domcontentloaded', timeout: 60000 }).then(() => page.evaluate(() => [...document.querySelectorAll('script[src],link[href]')].map((e) => e.src || e.href).filter((u) => /assets\//.test(u)))).catch((e) => [String(e)]);
res.meta = { servedAssets: served };
const id = 'REQ-402-403';
const m = mark(log); const r = { id, title: 'Build with a Grouping reaches the build start', viewport, theme, tried: [] };
try {
  let ucList = String(a.ucs || '').split(',').filter(Boolean);
  if (!ucList.length) {
    await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
    ucList = await page.evaluate(() => [...new Set([...document.querySelectorAll('[href*="/build/"],[data-uc],[data-usecase-id]')].map((e) => (e.getAttribute('href') || '').split('/build/')[1]?.split('/')[1] || e.getAttribute('data-uc') || e.getAttribute('data-usecase-id')).filter(Boolean))]);
    r.discoveredUcs = ucList;
  }
  for (const uc of ucList) {
    const t = { uc };
    r.tried.push(t);
    await page.goto(`${APP}/#/build/${a.session}/${uc}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    const open = page.locator('[data-build-custom], button:has-text("Start Use Case MVP with Genie")').first();
    try { await open.waitFor({ state: 'visible', timeout: 60000 }); } catch { t.skip = 'no wizard button'; continue; }
    await open.click();
    await page.locator('[data-step-go]').first().waitFor({ timeout: 60000 }).catch(() => {});
    await page.locator('[data-build-choice="advanced"]').first().click().catch(() => {});
    await page.waitForTimeout(1000);
    const fs = page.locator('[data-scope-part=grouping]');
    for (let i = 0; i < 14 && !(await fs.count()); i++) {
      const go = page.locator('[data-step-go=grouping]');
      if (await go.count()) { await go.first().click().catch(() => {}); await page.waitForTimeout(1500); continue; }
      const next = page.getByRole('button', { name: /^Next/ });
      for (let w = 0; w < 60 && (await next.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      if (!(await next.count())) break;
      await next.first().click(); await page.waitForTimeout(1500);
    }
    if (!(await fs.count())) { t.skip = 'no Data groups step'; await page.keyboard.press('Escape').catch(() => {}); continue; }
    const choices = await page.locator('[data-scope-part=grouping] [data-grouping-choice]').evaluateAll((l) => l.map((e) => e.getAttribute('data-grouping-choice')));
    t.choices = choices;
    const pick = choices.find((c) => c.includes('.') && c !== 'all') || choices.find((c) => c && c !== 'all');
    if (!pick) { t.skip = 'no non-all choice'; await page.keyboard.press('Escape').catch(() => {}); continue; }
    await page.locator(`[data-scope-part=grouping] [data-grouping-choice="${pick}"]`).first().click();
    t.picked = pick; await page.waitForTimeout(1500);
    const dlg = page.locator('[role=dialog]');
    const final = page.getByRole('button', { name: /All Good, Build it Now|Build it Now/ });
    for (let k = 0; k < 14 && !(await final.count()); k++) {
      const next = page.getByRole('button', { name: /^Next/ });
      for (let w = 0; w < 60 && (await next.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      if (!(await next.count())) break;
      await next.first().click(); await page.waitForTimeout(2000);
    }
    t.reachedFinal = !!(await final.count());
    t.dialogText = (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 500);
    await page.screenshot({ path: `${a.out}/shots/${id}_${viewport}_grouping.png` }).catch(() => {});
    if (a.submit && t.reachedFinal) {
      await final.first().click(); await page.waitForTimeout(8000);
      t.afterStart = (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 600);
    }
    break;
  }
  const ok = r.tried.find((t) => t.reachedFinal);
  if (!ok) r.error = 'no use case reached the last step with a non-all Grouping: ' + JSON.stringify(r.tried).slice(0, 400);
} catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
await settle(page, 1500);
r.shot = `shots/${id}_${viewport}_${theme}.png`;
await page.screenshot({ path: `${a.out}/${r.shot}` }).catch(() => {});
Object.assign(r, since(log, m));
r.rag = r.error || r.consoleErrors.length || r.pageErrors.length || r.badResponses.length ? 'FAIL' : 'PASS';
res.rows.push(r); res.save(); await browser.close();
