// Exploration (read-only): Home > Start > open run > Review > Build tab; dumps controls and text, opens bulk dialog without confirming.
import { appendFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out;
const res = results(out, { walk: 'cujc_buildpage_explore' });
const browser = await launch();
const { page } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const dump = async (name) => {
  const c = await page.evaluate(() => [...(document.querySelector('[role=dialog]') || document).querySelectorAll('button, a, [role=tab], [role=checkbox], input, select, textarea, [role=dialog], [data-implement-actions]')]
    .filter((e) => e.offsetParent !== null || e.getAttribute('role') === 'dialog').map((e) => `${e.tagName.toLowerCase()}|${e.getAttribute('role') || ''}|${e.type || ''}|${e.disabled ? 'DIS' : ''}|${(e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 70)}`));
  const t = (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 2500);
  appendFileSync(`${out}/controls.txt`, `\n=== ${name} url=${page.url().replace(APP, '')}\nTEXT: ${t}\n${c.slice(0, 150).join('\n')}\n`);
  await page.screenshot({ path: `${out}/shots/X_${name}.png` });
};
const step = async (name, fn) => { try { await fn(); } catch (e) { appendFileSync(`${out}/controls.txt`, `\nSTEPFAIL ${name}: ${e.message.slice(0, 300)}\n`); } };
await page.goto(APP + '/', { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
await step('home', () => dump('home'));
await step('start', async () => { await page.getByRole('button', { name: 'Get Started' }).first().click(); await page.getByRole('button', { name: /^Open run / }).first().waitFor({ timeout: 240000 }).catch(() => {}); await dump('start'); });
await step('open', async () => { const sm = page.getByRole('button', { name: /^Show \d+ more run/ }); if (await sm.count()) { await sm.click(); await settle(page, 1500); } await page.getByRole('button', { name: `Open run ${a.name || 'C47 bakery walk'}` }).first().click({ timeout: 8000 }); await page.locator('[data-implement-actions], [role=checkbox], input[type=checkbox]').first().waitFor({ timeout: 180000 }).catch(() => {}); await settle(page, 3000); await dump('review'); });
await step('build', async () => { await page.getByRole('button', { name: /^04 Build/ }).click(); await page.locator('[data-implement-actions], [role=checkbox], input[type=checkbox]').first().waitFor({ timeout: 180000 }).catch(() => {}); await settle(page, 4000); await dump('build'); });
await step('select', async () => { const cb = page.getByRole('checkbox'); appendFileSync(`${out}/controls.txt`, `\nCHECKBOXES ${await cb.count()}\n`); await cb.nth(1).check({ timeout: 5000 }); await cb.nth(2).check({ timeout: 5000 }); await settle(page, 1500); await dump('selected'); });
res.save(); await browser.close();
