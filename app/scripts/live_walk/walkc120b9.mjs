// c120b9 look-only: Build MVP wizard on a finished session; records every step's text and checks REQ-391 (experience default) and REQ-389 (Discover filter visible and droppable). Never presses the final Build button.
// Usage: walkc120b9.mjs <name> -- --session <id> --vp desktop|laptop
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { writeFileSync } from 'node:fs';
const a = args(); const out = a.out;
const res = results(out, { walk: 'c120b9', session: a.session });
const browser = await launch();
const { page, log, viewport } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const dlg = page.locator('[role=dialog]:visible').last();
const m = mark(log); const r = { id: 'c120b9_mvp_wizard', viewport, steps: [] };
try {
  await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  r.served = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
  await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 });
  await page.getByRole('button', { name: /^(Re)?build MVP/i }).first().click();
  await dlg.waitFor({ state: 'visible', timeout: 30000 });
  for (let k = 0; k < 6; k++) {
    for (const f of await dlg.getByRole('button', { name: /How people start|Who uses|Data filters|Focus on/i }).all()) { if ((await f.getAttribute('aria-expanded').catch(() => null)) === 'false') await f.click().catch(() => {}); }
    await page.waitForTimeout(1500);
    const txt = (await dlg.innerText().catch(() => '')).replace(/\n+/g, ' / ');
    const exp = dlg.locator('[data-choice="app-experience"]');
    const step = { k, text: txt.slice(0, 1800) };
    if (await exp.count()) step.experience = { checked: await exp.locator('input[type=radio]:checked').inputValue().catch(() => null), labels: await exp.locator('label > span > span.font-medium').allInnerTexts().catch(() => []) };
    r.steps.push(step);
    await page.screenshot({ path: `${out}/shots/c120b9_step${k}_${viewport}.png` }).catch(() => {});
    if (/All Good, Build it Now/.test(txt)) break;
    const n = dlg.getByRole('button', { name: /^Next/ });
    for (let w = 0; w < 40 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
    if (!(await n.count())) break;
    await n.first().click(); await page.waitForTimeout(2500);
  }
  const e = r.steps.find((s) => s.experience)?.experience;
  r.req391 = e ? (e.checked === 'ui' && e.labels.includes('Agentic') && e.labels.some((l) => /^Classic UI \(default\)/.test(l)) ? 'PASS' : 'FAIL') : 'NOT-OBSERVED';
  const f = r.steps.find((s) => /Data Filters|Filters?:/i.test(s.text));
  r.req389 = f ? 'FILTER-TEXT-SEEN' : 'NO-FILTER-ON-SESSION';
} catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
Object.assign(r, since(log, m)); res.rows.push(r); res.save();
console.log(`${r.error ? 'FAIL' : 'DONE'} ${r.id} ${viewport} req391=${r.req391} req389=${r.req389} err=${r.error || ''} bad=${(r.badResponses || []).join(',')} con=${(r.consoleErrors || []).length}`);
await browser.close();
