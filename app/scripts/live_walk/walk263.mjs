// REQ-263: Build MVP wizard Grouping step. Steps the wizard (never presses Build it Now), records the Grouping section text, choices, and any one-value refusal, per use case.
// Usage: --session <id> --vp desktop|laptop [--uc <title>]
import { writeFileSync, mkdirSync } from 'node:fs';
import { args, launch, openContext, settle, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const session = a.session; const vp = a.vp || 'desktop';
const browser = await launch(); const { page, log } = await openContext(browser, { viewport: vp, theme: 'light' });
mkdirSync(`${out}/shots`, { recursive: true });
const dlg = page.locator('[role=dialog]').filter({ hasText: /START USE CASE MVP/i }).first(); const rep = { vp, session, ucs: [] };
const save = () => writeFileSync(`${out}/walk263_${vp}.json`, JSON.stringify({ ...rep, log }, null, 1));
await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ state: 'visible', timeout: 60000 });
const titles = await page.getByRole('checkbox', { name: /^Select / }).evaluateAll((els) => els.map((e) => e.getAttribute('aria-label').replace(/^Select /, '')));
rep.titles = titles;
// REQ-263: record the asset files the App serves, so the walk can be matched to the build's hash.
rep.servedAssets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet][href]')].map((e) => e.getAttribute('src') || e.getAttribute('href')).filter((u) => /\/assets\//.test(u))); save();
for (const uc of (a.uc ? [a.uc] : titles.filter((t) => t !== 'all'))) {
  const m = mark(log); const r = { uc, steps: [] }; rep.ucs.push(r);
  try {
    const rowOf = page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${uc}`, exact: true }) }).filter({ has: page.getByRole('button', { name: /Build MVP|Open MVP|Building|Rebuild MVP/ }) }).last();
    await rowOf.getByRole('button', { name: /^(Re)?build MVP/i }).first().click({ timeout: 15000 });
    await dlg.waitFor({ state: 'visible', timeout: 30000 });
    // REQ-263: step 1 renders "Loading the steps…" first; picking Advanced before it is ready left the wizard on Standard, which has no Data groups step.
    const advFirst = dlg.getByRole('radio', { name: /Advanced MVP build settings/ }).first();
    await advFirst.waitFor({ state: 'visible', timeout: 60000 }); await advFirst.check({ timeout: 15000 }); r.advancedChecked = await advFirst.isChecked(); await page.waitForTimeout(1000);
    for (let k = 0; k < 14; k++) {
      const adv = dlg.getByRole('radio', { name: /Advanced MVP build settings/ }); if (await adv.count()) { await adv.first().check().catch(() => {}); await page.waitForTimeout(500); }
      const gone = dlg.getByText(/is not one go\/inspire built that you can open/);
      if (await gone.count()) { await dlg.getByRole('radio', { name: /Create a new App/ }).first().check().catch(() => {}); await page.waitForTimeout(1500); }
      const open = dlg.getByRole('button', { name: /^Change Data groups in Advanced$/ });
      if (!(await dlg.locator('[data-scope-step=grouping], [data-scope-step=first_run]').count()) && (await open.count())) { await open.first().click().catch(() => {}); await page.waitForTimeout(2500); }
      const g = dlg.locator('[data-scope-step=grouping], [data-scope-step=first_run]').first();
      if (await g.count()) {
        r.grouping = { text: (await g.innerText()).replace(/\n+/g, ' / ').slice(0, 1500), options: await g.locator('select option, [role=radio], [role=option], input[type=checkbox]').evaluateAll((els) => els.map((e) => (e.getAttribute('aria-label') || e.innerText || e.closest('label')?.innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean)), nextDisabled: await dlg.getByRole('button', { name: /^(Next|Continue)/ }).first().isDisabled().catch(() => null) };
        await page.screenshot({ path: `${out}/shots/REQ-263_${uc.replace(/\W+/g, '_')}_${vp}.png` }).catch(() => {});
        break;
      }
      r.steps.push({ text: (await dlg.innerText()).replace(/\n+/g, ' / ').slice(0, 1500), buttons: await dlg.getByRole('button').evaluateAll((els) => els.map((e) => (e.innerText || e.getAttribute('aria-label') || '').trim()).filter(Boolean)) }); await page.screenshot({ path: `${out}/shots/REQ-263_${uc.replace(/\W+/g, '_')}_${vp}_s${k}.png` }).catch(() => {});
      const n = dlg.getByRole('button', { name: /^(Next|Continue)/ });
      for (let w = 0; w < 60 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      if (!(await n.count())) break;
      await n.first().click(); await page.waitForTimeout(2500);
    }
    r.reachedGrouping = !!r.grouping; r.whole = /Whole data as one group/.test(r.grouping?.text || '') || /Whole data as one group/.test(JSON.stringify(r.grouping?.options || []));
    r.placeholder = /a data value/.test(await dlg.innerText().catch(() => ''));
  } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); await page.screenshot({ path: `${out}/shots/REQ-263_${uc.replace(/\W+/g, '_')}_${vp}_error.png` }).catch(() => {}); r.dialogs = await dlg.count().catch(() => -1); r.buttons = await page.getByRole('button').evaluateAll((els) => els.map((e) => (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 40)).filter(Boolean)).catch(() => []); }
  r.log = since(log, m); save();
  await page.keyboard.press('Escape').catch(() => {}); await page.waitForTimeout(1500);
  if (await dlg.count()) { await dlg.getByRole('button', { name: /^(Cancel|Close)/ }).first().click().catch(() => {}); await page.waitForTimeout(1000); }
}
await browser.close(); save();
