// REQ-649: "Let me choose" and "Let Inspire find" differ only in which tables they pick; every later step is the same component tree.
// Usage: --catalog <catalog both paths pick>. Walks the wizard twice per viewport (find, then choose) with the same catalog, records the DOM of
// every step after the Data step (ids stripped, text kept), and fails on the first step whose DOM or step order differs between the two paths.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-649', title: 'Let me choose and Let Inspire find draw the same steps after the table choice', needs: ['catalog'],
  route: () => '/#/home',
  async steps(page, a) {
    const dialog = () => page.getByRole('dialog').first();
    const next = () => dialog().getByRole('button', { name: 'Next', exact: true });
    const until = async (fn, what, ms = 120000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn().catch(() => false)) return; await page.waitForTimeout(500); } throw new Error(`timeout: ${what}`); };
    a.paths = {};
    async function walkPath(kindId) {
      await page.goto(page.url().split('#')[0] + '#/home', { waitUntil: 'domcontentloaded' });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(2500);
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
      const kind = dialog().locator(`[data-wiz-kind="${kindId}"]`);
      if ((await kind.getAttribute('aria-pressed')) !== 'true') await kind.click();
      if (kindId === 'find') {
        await dialog().getByRole('radio', { name: /Choose catalogs/ }).or(dialog().getByText('Choose catalogs', { exact: true })).first().click();
        const row = dialog().locator(`[data-wiz-scope-catalog="${a.catalog}"]`);
        await until(async () => (await row.count()) > 0, `catalog ${a.catalog} listed`);
        await dialog().getByRole('button', { name: 'Clear all' }).click();
        await row.locator('input[type=checkbox]').check();
      } else {
        const row = dialog().locator(`[data-grid-row="${a.catalog}"]`);
        await until(async () => (await row.count()) > 0, `catalog ${a.catalog} in the grid`);
        await row.locator('input[type=checkbox]').first().check();
      }
      await until(async () => !(await next().isDisabled()), 'Data reports ready');
      await next().click();
      const startBtn = dialog().locator('[data-wiz-start]');
      const seen = [], dom = {};
      for (let i = 0; i < 8; i++) {
        await dialog().locator('[data-wiz-heading]').first().waitFor({ timeout: 30000 });
        const step = await dialog().locator('[data-wiz-step]:visible').first().getAttribute('data-wiz-step');
        await until(async () => (await dialog().locator('[role="progressbar"]:visible').count()) === 0 && (await dialog().locator('[data-tree-resting]').count()) === 0, `${step} settles`);
        await page.waitForTimeout(800);
        seen.push(step);
        dom[step] = await dialog().locator(`[data-wiz-step="${step}"]`).first().evaluate((el) => el.outerHTML.replace(/\s(id|for|aria-labelledby|aria-describedby|aria-controls)="[^"]*"/g, '').replace(/\s(style|class)="[^"]*"/g, ' $1'));
        if (await startBtn.isVisible()) break;
        await until(async () => (await startBtn.isVisible()) || !(await next().isDisabled()), `${step} reports ready`);
        if (await startBtn.isVisible()) { if (!seen.includes('review')) { seen.push('review'); } break; }
        await next().click();
      }
      a.paths[kindId] = { seen, dom };
      await page.screenshot({ path: `${a.out}/shots/${spec.id}_${kindId}_last_${page.viewportSize().width}.png` }).catch(() => {});
      await page.keyboard.press('Escape').catch(() => {});
    }
    await walkPath('find');
    await walkPath('choose');
  },
  async expect(page, a) {
    const c = checks();
    const f = a.paths?.find, m = a.paths?.choose;
    c.ok(f && m, 'a path was not walked');
    if (!f || !m) return c.failures;
    console.log('STEPS find', f.seen.join('>'), '| choose', m.seen.join('>'));
    c.ok(f.seen.join('>') === m.seen.join('>'), `step order differs: find ${f.seen.join('>')} vs choose ${m.seen.join('>')}`);
    const after = f.seen.filter((s) => s !== 'data' && s !== 'scope');
    c.ok(after.length >= 3, `too few steps after the table choice: ${after.join(',')}`);
    for (const s of after) {
      const x = f.dom[s], y = m.dom[s];
      if (!x || !y) { c.ok(false, `step ${s} drawn on only one path`); continue; }
      c.ok(x.length > 300, `step ${s} is empty on the find path`);
      let i = 0; while (i < x.length && x[i] === y[i]) i++;
      console.log(`DOM ${s}: find ${x.length} choose ${y.length} ${x === y ? 'IDENTICAL' : 'DIFF at ' + i + ' find[' + x.slice(Math.max(0, i - 60), i + 80) + '] choose[' + y.slice(Math.max(0, i - 60), i + 80) + ']'}`);
      c.ok(x === y, `step ${s} differs between find and choose at char ${i}`);
    }
    c.ok(await page.locator('[role=alert]:visible').count() === 0, 'an error alert is shown');
    return c.failures;
  },
};
main(spec, import.meta.url);
