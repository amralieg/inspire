// c120c10b: REQ-392 on a BUILT App: the top bar and the avatar menu list no Agent entry, there is no rail or Agent page, and a deep link to #/<page>/agent falls back to Work.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results } from './walklib.mjs';

const a = args();
const out = a.out;
const APP = process.env.WALK_APP.replace(/\/$/, '');
const res = results(out, { walk: 'c120c10b', rows: 'REQ-392' });
const browser = await launch();
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const failures = []; let detail = '';
  try {
    await page.goto(`${APP}/`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    await page.locator('[data-mode-switch], header.top').first().waitFor({ timeout: 60000 });
    await settle(page, 2000);
    const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    writeFileSync(`${out}/served_assets_${viewport}.txt`, assets.join('\n'));
    const landed = page.url();
    const pageId = (landed.match(/#\/([^/?]+)/) || [])[1] || '';
    const top = (await page.locator('header.top [data-mode]').allInnerTexts().catch(() => [])).map((t) => t.trim());
    await page.locator('[data-avatar-menu] button').first().click({ timeout: 15000 });
    const menu = page.getByRole('menu'); await menu.waitFor({ state: 'visible', timeout: 10000 });
    const items = (await menu.getByRole('menuitem').allInnerTexts()).map((t) => t.trim());
    await page.screenshot({ path: `${out}/shots/REQ-392_${viewport}.png` });
    await page.keyboard.press('Escape');
    const words = [...top, ...items];
    if (!items.length) failures.push('avatar menu has no entries');
    if (words.some((w) => /agent/i.test(w))) failures.push(`Agent entry: ${words.filter((w) => /agent/i.test(w)).join(' | ')}`);
    if (await page.locator('[data-rail], nav.side, [data-agent-page]').count()) failures.push('rail or Agent page present');
    const bodyNav = await page.evaluate(() => [...document.querySelectorAll('nav a, nav button, aside a, aside button')].map((e) => (e.innerText || '').trim()).filter((t) => /agent/i.test(t)));
    if (bodyNav.length) failures.push(`Agent in nav/aside: ${bodyNav.join(' | ')}`);
    await page.goto(`${APP}/#/${pageId}/agent`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
    if (await page.locator('[data-agent-page]').count()) failures.push('deep link shows the Agent page');
    if (!/#\/[^/]+\/work$/.test(page.url())) failures.push(`deep link did not fall back to Work: ${new URL(page.url()).hash}`);
    detail = `landed ${new URL(landed).hash} top=[${top.join(' | ')}] menu=[${items.join(' | ')}] deeplink->${new URL(page.url()).hash} assets=${assets.join(',')}`;
  } catch (e) { failures.push(`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`); await page.screenshot({ path: `${out}/shots/fail_${viewport}.png` }).catch(() => {}); }
  const r = { id: `REQ-392_${viewport}`, viewport, failures, detail, consoleErrors: log.consoleErrors, pageErrors: log.pageErrors, badResponses: log.badResponses };
  r.rag = !failures.length && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
  console.log(`${r.rag} ${r.id} failures=${failures.join(' | ')} console=${log.consoleErrors.length} page=${log.pageErrors.length} bad=${log.badResponses.join(',')} ${detail}`);
  res.rows.push(r); res.save(); await context.close();
}
await browser.close();
