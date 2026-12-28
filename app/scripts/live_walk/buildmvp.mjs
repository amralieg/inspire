// REQ-800 / REQ-C47-004 prerequisite: Build MVP on one use case of a finished Discover session, driving the MVP wizard.
// Args: --session <id> [--uc <title>] [--go] (without --go it steps to the last page, dumps every page's text and buttons, and never presses the final button) [--vp desktop|laptop].
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out; const session = a.session;
if (!session) throw new Error('--session required');
const res = results(out, { walk: 'buildmvp', session });
const browser = await launch();
const ctx = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const { page, log } = ctx;
const dlg = page.locator('[role=dialog]');
const dump = []; const meta = {};
const names = () => dlg.getByRole('button').evaluateAll((l) => l.map((b) => (b.getAttribute('aria-label') || b.innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean));
let n = 0;
async function snap(tag) {
  n++; const t = (await dlg.innerText().catch(() => '')).replace(/\n+/g, ' / ').slice(0, 1500);
  dump.push({ n, tag, buttons: await names().catch(() => []), text: t });
  await page.screenshot({ path: `${out}/shots/B${String(n).padStart(2, '0')}_${tag}.png` }).catch(() => {});
  writeFileSync(`${out}/dump.json`, JSON.stringify(dump, null, 1));
}
try {
  await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 });
  const titles = (await page.getByRole('checkbox', { name: /^Select / }).evaluateAll((l) => l.map((x) => x.getAttribute('aria-label').replace(/^Select /, '')))).filter((x) => x !== 'all');
  meta.titles = titles; const uc = a.uc || titles[0]; meta.uc = uc;
  const row = page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${uc}`, exact: true }) }).filter({ has: page.getByRole('button', { name: /Build MVP/ }) }).last();
  await row.getByRole('button', { name: /Build MVP/ }).first().click(); await settle(page, 4000);
  await dlg.first().waitFor({ timeout: 30000 }); await snap('open'); await dlg.getByRole('button', { name: /^Next/ }).first().waitFor({ timeout: 60000 }).catch(() => {});
  for (let k = 0; k < 16; k++) {
    const bs = await names();
    const fin = bs.find((b) => /^(Build MVP|Build now|Start build|Build)$/i.test(b) || /^Review & build$/i.test(b) && false);
    const next = dlg.getByRole('button', { name: /^Next/ });
    if (fin && !(await next.count())) { meta.finalButton = fin; if (a.go) { await dlg.getByRole('button', { name: fin, exact: true }).click(); await settle(page, 5000); await snap('submitted'); meta.submitted = true; } break; }
    if (!(await next.count())) {
      let b2; for (let w = 0; w < 60 && !b2; w++) { await page.waitForTimeout(3000); b2 = (await names()).find((b) => /^(Build|Start|Run|All Good)/i.test(b) && !/^Change/.test(b)); }
      meta.stuck = await names(); await snap('last');
      if (b2) { meta.finalButton = b2; if (a.go) { await dlg.getByRole('button', { name: b2, exact: true }).click(); await settle(page, 8000); await snap('submitted'); meta.submitted = true; meta.url = page.url().replace(APP, ''); } }
      break;
    }
    for (let w = 0; w < 40 && (await next.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
    if (await next.first().isDisabled().catch(() => false)) { meta.disabledNext = true; await snap('disabled'); break; }
    await next.first().click(); await page.waitForTimeout(2500); await snap(`step${k}`);
  }
} catch (e) { meta.error = String(e.message).split('\n')[0]; await snap('error').catch(() => {}); }
Object.assign(res, { meta, log, rag: meta.error ? 'FAIL' : 'PASS' }); res.save();
await browser.close();
