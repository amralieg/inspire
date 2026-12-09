// c52 b64: read-only probe: Build tab rail > select use case > list the action buttons. args --session --title
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, APP } from './walklib.mjs';
const a = args(); const browser = await launch(); const { page } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 8000);
await page.getByRole('button', { name: /^04\b/ }).click(); await page.locator('[data-implement-rail]').first().waitFor({ timeout: 120000 });
const it = page.locator('[data-implement-rail] button', { hasText: a.title }).first(); await it.waitFor({ timeout: 60000 }); await it.click(); await settle(page, 4000);
await page.getByRole('button', { name: /Add or change features/ }).first().click(); await settle(page, 3000);
const info = { actions: await page.evaluate(() => [...document.querySelectorAll('[role=dialog],[data-vibe-features-dialog]')].map((e) => ({ text: e.innerText.slice(0, 300), buttons: [...e.querySelectorAll('button')].map((b) => (b.getAttribute('aria-label') || b.innerText).trim()) }))), body: (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 3000) };
writeFileSync(`${a.out}/probe.json`, JSON.stringify(info, null, 1)); await page.screenshot({ path: `${a.out}/probe.png` }); await browser.close();
