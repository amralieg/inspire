// Exploration 2 (read-only): Review list, use case detail, Generate docs dialog of an existing run. Opens dialogs only, never submits.
import { appendFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out;
const res = results(out, { walk: 'explore2' });
const browser = await launch();
const { page } = await openContext(browser, {});
const dump = async (name) => {
  const c = await page.evaluate(() => [...(document.querySelector('[role=dialog]') || document).querySelectorAll('button, a, [role=tab], [role=checkbox], input, select, textarea, [role=dialog]')]
    .filter((e) => e.offsetParent !== null || e.getAttribute('role') === 'dialog').map((e) => `${e.tagName.toLowerCase()}|${e.getAttribute('role') || ''}|${e.type || ''}|${e.disabled ? 'DIS' : ''}|${(e.getAttribute('aria-label') || e.innerText || e.value || e.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 90)}`));
  const t = (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 1200);
  appendFileSync(`${out}/controls.txt`, `\n=== ${name} url=${page.url().replace(APP, '')}\nTEXT: ${t}\n${c.slice(0, 120).join('\n')}\n`);
  await page.screenshot({ path: `${out}/shots/X_${name}.png` });
};
const step = async (name, fn) => { try { await fn(); } catch (e) { appendFileSync(`${out}/controls.txt`, `\nSTEPFAIL ${name}: ${e.message.slice(0, 300)}\n`); } };
await page.goto(APP + '/#/start', { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
await step('open', async () => { await page.getByRole('button', { name: /^Open run / }).first().click({ timeout: 8000 }); await settle(page, 5000); await dump('review_list'); });
await step('uc', async () => { await page.getByRole('button', { name: /^Calculate value/ }).first().waitFor({ timeout: 5000 }).catch(() => {}); await page.locator('[data-uc-row], article, [role=row]').first().click({ timeout: 8000 }); await settle(page, 3000); await dump('uc_detail'); });
await step('docs', async () => { await page.keyboard.press('Escape'); await page.getByRole('button', { name: /Generate docs|Re-generate docs/ }).first().click({ timeout: 8000 }); await settle(page, 3000); await dump('docs_dialog'); });
res.save(); await browser.close();
