// walkdevH2: open Build MVP on the first use case of a finished Discover session, tick Dashboard and Alert, step to the end.
// --session ID  --final 0|1 (1 clicks the final build button)  --vp desktop|laptop. One screenshot per wizard step: BLD_<vp>_<n>.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const session = a.session; const vp = a.vp || 'desktop';
const res = results(out, { walk: 'devh2-build', session, vp });
const browser = await launch(); const ctx = await openContext(browser, { viewport: vp, theme: 'light' }); const { page, log } = ctx;
const steps = []; const m0 = mark(log);
try {
  await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  const btn = page.getByRole('button', { name: /Build MVP/ }).first(); await btn.waitFor({ state: 'visible', timeout: 60000 });
  await btn.click(); await page.waitForTimeout(3000);
  for (let n = 1; n <= 16; n++) {
    for (let w = 0; w < 30 && /Loading (the steps|the use case)|Checking/.test(await page.locator('body').innerText()); w++) await page.waitForTimeout(2000);
    await settle(page, 1500);
    const perm = page.getByRole('dialog').filter({ hasText: 'Permission Required' }).last();
    if (await perm.count()) { await perm.getByText('Advanced').first().click().catch(() => {}); await page.waitForTimeout(1000); console.log('PERM', JSON.stringify((await perm.innerText()).replace(/\s+/g, ' ').slice(0, 1500))); await page.screenshot({ path: `${out}/shots/BLD_${vp}_perm.png` }); throw new Error('permission dialog'); }
    const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    const cards = await page.locator('[data-output-card]').evaluateAll((l) => l.map((x) => `${x.getAttribute('data-output-card')}=${x.getAttribute('aria-checked')}${x.disabled ? '(disabled)' : ''}`));
    if (cards.length) {
      for (const id of ['dashboard', 'alert']) {
        const c = page.locator(`[data-output-card="${id}"]`);
        if (await c.count() && (await c.getAttribute('aria-checked')) !== 'true' && !(await c.isDisabled())) { await c.click(); await page.waitForTimeout(800); }
      }
    }
    const em = page.locator('[data-output="alert"] input[type=text], [data-output="alert"] input:not([type=checkbox])').first();
    if (await em.count() && !(await em.inputValue())) { await em.fill('amr.ali@databricks.com'); await page.waitForTimeout(800); }
    const after = await page.locator('[data-output-card]').evaluateAll((l) => l.map((x) => `${x.getAttribute('data-output-card')}=${x.getAttribute('aria-checked')}`));
    await page.screenshot({ path: `${out}/shots/BLD_${vp}_${String(n).padStart(2, '0')}.png` });
    const dlg = (await page.locator('[role=dialog]').last().innerText().catch(() => body)).replace(/\s+/g, ' ').slice(0, 500); // stuck detector compares the dialog text, not the background page
    if (steps.length && steps.at(-1).text === dlg && steps.at(-1).stuck) { console.log('STUCK'); break; } steps.push({ n, cards, after, text: dlg, stuck: steps.length && steps.at(-1).text === dlg });
    console.log('STEP', n, JSON.stringify({ cards, after, text: dlg }));
    const fin = page.getByRole('button', { name: /^(Build|Start build|Build now|Launch|Build MVP|Review & build)\b/i });
    const next = page.getByRole('button', { name: /^Next\b/ });
    for (let w = 0; w < 30 && await next.count() && !(await next.first().isEnabled()); w++) await page.waitForTimeout(2000);
    if (await next.count() && await next.first().isEnabled()) { await next.first().click(); await page.waitForTimeout(2500); continue; }
    const fb = page.locator('[role=dialog] button:visible').filter({ hasText: /^(All Good, Build it Now|Build it Now|Start build|Launch)/i });
    console.log('NO_NEXT buttons:', JSON.stringify(await page.locator('button:visible').evaluateAll((l) => l.map((x) => (x.getAttribute('aria-label') || x.innerText).trim().slice(0, 40)))));
    if (a.final === '1' && await fb.count()) { await fb.last().click(); await page.waitForTimeout(8000); await page.screenshot({ path: `${out}/shots/BLD_${vp}_launched.png` }); console.log('LAUNCHED', page.url().replace(/\?.*/, '')); console.log('AFTER', JSON.stringify((await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 600))); }
    break;
  }
} catch (e) { console.log('ERR', String(e.message).split('\n')[0]); await page.screenshot({ path: `${out}/shots/BLD_${vp}_err.png` }).catch(() => {}); }
res.steps = steps; res.errors = since(log, m0); res.save();
console.log('ERRORS', JSON.stringify(res.errors).slice(0, 600));
await browser.close();
