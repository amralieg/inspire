// Shared steps of the wk58 row walks (REQ-637, REQ-638, REQ-640): the Start wizard from Home to a named step on a live install.
// reach(page, a, 'tree'|'domains') opens the wizard, ticks catalog a.catalog under "Let Inspire find suitable data", and presses Next until the step shows.
export async function until(page, fn, what, ms = 120000) {
  const t = Date.now();
  while (Date.now() - t < ms) { if (await fn().catch(() => false)) return; await page.waitForTimeout(400); }
  throw new Error(`timeout: ${what}`);
}

// The asset file names the page was served, e.g. index-AbC123.js: compared with the built dist by the coordinator's result line.
export async function servedAssets(page) {
  return page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet][href]')].map((e) => (e.getAttribute('src') || e.getAttribute('href')).split('/').pop()).filter((n) => /^index-/.test(n)));
}

export async function reach(page, a, target) {
  const dialog = () => page.getByRole('dialog').first();
  const next = () => dialog().getByRole('button', { name: 'Next', exact: true });
  a.served = await servedAssets(page);
  const getStarted = page.getByRole('button', { name: 'Get Started' }).first();
  if (await getStarted.isVisible().catch(() => false)) await getStarted.click({ timeout: 20000 });
  await page.locator('[data-start-new]').first().click({ timeout: 30000 });
  await dialog().waitFor({ timeout: 20000 });
  const data = () => dialog().locator('[data-wiz-step="data"]');
  for (let i = 0; i < 6 && !(await data().isVisible()); i++) {
    const name = dialog().getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division');
    if (await name.count()) await name.fill('Example Co');
    const path = dialog().locator('[data-wiz-path="discover"]'); if (await path.isVisible()) await path.click();
    await next().click();
  }
  const kind = dialog().locator('[data-wiz-kind="find"]');
  if ((await kind.getAttribute('aria-pressed')) !== 'true') await kind.click();
  await dialog().getByRole('radio', { name: /Choose catalogs/ }).or(dialog().getByText('Choose catalogs', { exact: true })).first().click();
  const row = dialog().locator(`[data-wiz-scope-catalog="${a.catalog}"]`);
  await until(page, async () => (await row.count()) > 0, `catalog ${a.catalog} listed`);
  await dialog().getByRole('button', { name: 'Clear all' }).click();
  await row.locator('input[type=checkbox]').check();
  await until(page, async () => !(await next().isDisabled()), 'Data reports ready');
  await next().click();
  await dialog().locator('[data-wiz-step="tree"]').waitFor({ timeout: 60000 });
  const settled = async () => (await dialog().locator('[data-tree-lists]').count()) > 0 && (await dialog().locator('[data-tree-resting]').count()) === 0 && (await dialog().locator('[role="progressbar"]:visible').count()) === 0;
  if (target === 'tree') { await until(page, settled, 'Classify settles', 240000); return dialog(); }
  await until(page, settled, 'Classify settles', 240000);
  await until(page, async () => !(await next().isDisabled()), 'Classify ready');
  await next().click();
  // Links, then Filters (when the wizard has them), until Domains shows.
  for (let i = 0; i < 6 && !(await dialog().locator('[data-wiz-step="domains"]').count()); i++) {
    await until(page, async () => (await dialog().locator('[role="progressbar"]:visible').count()) === 0, 'step settles', 240000);
    await until(page, async () => !(await next().isDisabled()), 'step ready');
    await next().click();
    await page.waitForTimeout(300);
  }
  return dialog();
}
