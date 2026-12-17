// REQ-189 R05/R06/R07 on a built MVP page: Open App link, Genie Agent tile, Add or change features (vibe). Never clicks Rebuild.
// Usage: --session <id> --uc <use case id> --vp desktop|laptop
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'walk189o', session: a.session });
const meta = {};
const browser = await launch();
const ctx = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const { page, log, viewport, theme } = ctx;
async function row(id, title, fn) {
  const m = mark(log); const r = { id, title, viewport, theme };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, 1500);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${a.out}/${r.shot}` }).catch(() => {});
  Object.assign(r, since(log, m));
  r.rag = r.error || r.consoleErrors.length || r.pageErrors.length || r.badResponses.length ? 'FAIL' : (r.rag || 'PASS');
  res.rows.push(r); res.meta = meta; res.save();
}
await page.goto(`${APP}/#/build/${a.session}/${a.uc}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
await row('R05_open_app', 'Built MVP page offers Open App to the published App', async () => {
  const link = page.getByRole('link', { name: /^Open App$/ }).first();
  await link.waitFor({ state: 'visible', timeout: 30000 });
  meta.appHref = await link.getAttribute('href'); meta.appTarget = await link.getAttribute('target');
  if (!/^https:\/\/[^/]+\.databricksapps\.com\/?$/.test(meta.appHref || '')) return { rag: 'FAIL', cause: `Open App href ${meta.appHref}` };
  await page.getByText('Running', { exact: true }).first().waitFor({ state: 'visible', timeout: 15000 });
});
await row('R06_genie', 'Genie Agent tile is Live and links to its space', async () => {
  const link = page.getByRole('link', { name: 'Open the Genie Agent', exact: true });
  await link.waitFor({ state: 'visible', timeout: 30000 });
  meta.genieHref = await link.getAttribute('href');
  if (!/\/genie\/rooms\/[0-9a-f]{20,}/.test(meta.genieHref || '')) return { rag: 'FAIL', cause: `Genie href ${meta.genieHref}` };
  await page.getByText('Live', { exact: true }).first().waitFor({ state: 'visible', timeout: 15000 });
  await page.getByRole('button', { name: 'Versions of the Genie Agent' }).click(); await settle(page, 2500);
  meta.genieVersionsText = (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 300);
  await page.keyboard.press('Escape').catch(() => {});
});
await row('R07_vibe', 'Add or change features takes a vibe and lists it as a change waiting', async () => {
  await page.goto(`${APP}/#/build/${a.session}/${a.uc}`, { waitUntil: 'domcontentloaded' }); await settle(page, 5000);
  await page.getByRole('button', { name: /^Add or change features/ }).first().click();
  const dlg = page.locator('[data-vibe-features-dialog]');
  await dlg.waitFor({ state: 'visible', timeout: 30000 });
  const text = 'Show the stock level of each product next to its forecast';
  await dlg.locator('textarea').first().fill(text);
  await dlg.getByRole('button', { name: /Add vibe/ }).click(); await settle(page, 1500);
  const waiting = dlg.getByRole('region', { name: 'Changes waiting' });
  meta.waitingText = (await waiting.innerText()).replace(/\n+/g, ' / ').slice(0, 300);
  if (!meta.waitingText.includes('stock level')) return { rag: 'FAIL', cause: `vibe not listed: ${meta.waitingText}` };
  meta.rebuildLabel = (await dlg.locator('[data-rebuild]').innerText()).trim();
  await dlg.getByRole('button', { name: 'Close', exact: true }).last().click(); await settle(page, 1000);
  meta.buttonAfter = (await page.getByRole('button', { name: /^Add or change features/ }).first().innerText()).trim();
  if (!/\(1\)/.test(meta.buttonAfter)) return { rag: 'FAIL', cause: `button reads ${meta.buttonAfter}` };
});
res.meta = meta; res.save();
await browser.close();
