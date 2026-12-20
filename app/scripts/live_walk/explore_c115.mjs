// c115w1 exploration: opens #/build (newest finished run) and dumps URL, text, buttons and links, then follows each use-case link found and dumps again. Read-only.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const res = results(a.out, { walk: 'explore_c115' });
const browser = await launch();
const { page, log } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
const dump = async (tag) => {
  const r = { id: tag, url: page.url(), text: (await page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 2500),
    buttons: await page.getByRole('button').allInnerTexts().catch(() => []), links: await page.locator('a[href]').evaluateAll((l) => l.map((e) => `${e.innerText.trim().slice(0, 40)} -> ${e.getAttribute('href')}`).slice(0, 60)).catch(() => []),
    steps: await page.locator('[data-wizard-header] [aria-current],[data-step-go],[data-scope-step]').allInnerTexts().catch(() => []) };
  res.rows.push(r); res.save(); await page.screenshot({ path: `${a.out}/shots/${tag}.png` }).catch(() => {});
};
for (const route of String(a.routes || '#/build,#/runs,#/start').split(',')) {
  await page.goto(`${APP}/${route}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 7000); await dump(`x_${route.replace(/\W/g, '_')}`);
}
res.rows.push({ id: 'log', ...log }); res.save(); await browser.close();
