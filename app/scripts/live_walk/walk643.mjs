// REQ-643: "Let Inspire find suitable data" works end to end on a live install: catalogs, Find suitable, Classify, Links, Filters, Domains, Review, one launch.
// Usage: --catalog <catalog to tick> [--noLaunch]. Records each step reached and the launch response (run id); the first missing element fails the row.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-643', title: 'Let Inspire find suitable data runs end to end to a launch', needs: ['catalog'],
  route: () => '/#/home',
  async steps(page, a) {
    a.reached = []; a.posts = [];
    page.on('response', async (r) => { const q = r.request(); const p = new URL(r.url()).pathname; if (q.method() === 'POST' && p.startsWith('/api')) a.posts.push(`${r.status()} ${p}${r.status() >= 400 ? ' ' + (await r.text().catch(() => '')).slice(0, 300) : ''}`); });
    const dialog = () => page.getByRole('dialog').first();
    const next = () => dialog().getByRole('button', { name: 'Next', exact: true });
    const until = async (fn, what, ms = Number(a.waitMs) || 90000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn().catch(() => false)) return; await page.waitForTimeout(500); } a.stuck = (await dialog().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 400); console.log('STUCK', what, a.stuck); throw new Error(`timeout: ${what}`); };
    // /#/home is the landing page: Get Started opens Runs (Choose), where Start New Discovery opens the wizard.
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
    a.reached.push('data');
    // The Data step holds the find/choose cards (find is pressed by default: clicking it again would unselect it) and the embedded scope:
    // "Choose catalogs" lists one checkbox per catalog under [data-wiz-scope-catalog].
    const kind = dialog().locator('[data-wiz-kind="find"]');
    if ((await kind.getAttribute('aria-pressed')) !== 'true') await kind.click();
    await dialog().getByRole('radio', { name: /Choose catalogs/ }).or(dialog().getByText('Choose catalogs', { exact: true })).first().click();
    const row = dialog().locator(`[data-wiz-scope-catalog="${a.catalog}"]`);
    await until(async () => (await row.count()) > 0, `catalog ${a.catalog} listed`);
    await dialog().getByRole('button', { name: 'Clear all' }).click();
    await row.locator('input[type=checkbox]').check(); a.reached.push('catalog ticked');
    await until(async () => !(await next().isDisabled()), 'Data reports ready');
    await next().click();
    // Each step: wait for its section, let it settle, record, press Next (Review shows Start instead).
    const startBtn = dialog().locator('[data-wiz-start]');
    for (let i = 0; i < 8 && !(await startBtn.isVisible()); i++) {
      await dialog().locator('[data-wiz-heading]').first().waitFor({ timeout: 30000 });
      const step = await dialog().locator('[data-wiz-step]:visible').first().getAttribute('data-wiz-step').catch(() => '?');
      await until(async () => (await dialog().locator('[role="progressbar"]:visible').count()) === 0, `${step} settles`);
      if (step === 'links') a.links = await dialog().locator('[data-wiz-link]').count();
      if (step === 'tree') a.tables = await dialog().locator('[data-wiz-step="tree"] input[type=checkbox]').count();
      // A scope of more than 100 tables arrives with everything Excluded (by design): a user moves one small schema to Included, as the step says.
      if (step === 'tree' && (await next().isDisabled())) {
        const out = dialog().locator('[data-tree-list="out"]');
        await out.locator(`[data-tree-expand="${a.catalog}"]`).click();
        const schemas = out.locator(`[data-tree-item][data-level="schema"]`);
        await schemas.first().waitFor({ timeout: 30000 });
        await schemas.first().locator('input[type=checkbox]').check();
        await out.getByRole('button', { name: 'Include selected' }).click();
        a.movedSchema = await dialog().locator('[data-tree-list="in"] [data-tree-item][data-level="schema"]').first().getAttribute('data-tree-item').catch(() => null);
        a.reached.push('schema moved to Included');
      }
      a.reached.push(step);
      await until(async () => (await startBtn.isVisible()) || !(await next().isDisabled()), `${step} reports ready`);
      if (await startBtn.isVisible()) break;
      await next().click();
    }
    a.reached.push('review');
    await page.screenshot({ path: `${a.out}/shots/${spec.id}_review_${page.viewportSize().width}.png` }).catch(() => {});
    if (a.noLaunch) return;
    const launched = page.waitForResponse((r) => r.request().method() === 'POST' && /\/api\/.*(launch|run|discover)/i.test(new URL(r.url()).pathname), { timeout: 120000 });
    await startBtn.click();
    const r = await launched; a.launch = { status: r.status(), path: new URL(r.url()).pathname, body: (await r.text().catch(() => '')).slice(0, 300) };
    a.reached.push('launched');
    await page.waitForTimeout(4000);
  },
  async expect(page, a) {
    const c = checks();
    console.log('REACHED', (a.reached || []).join(' > '), 'links', a.links, 'tables', a.tables, 'launch', JSON.stringify(a.launch || null));
    for (const s of ['data', 'catalog ticked', 'tree', 'links', 'filters', 'review']) c.ok((a.reached || []).includes(s), `step not reached: ${s}`);
    c.ok(await page.locator('[role=alert]:visible').count() === 0, 'an error alert is shown');
    if (!a.noLaunch) c.ok(a.launch && a.launch.status < 300, `launch failed: ${JSON.stringify(a.launch)}`);
    const bad = (a.posts || []).filter((p) => /^(5|4)/.test(p)); c.ok(!bad.length, `failing POSTs: ${bad.join(', ')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
