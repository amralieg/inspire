// REQ-AUD-04: the run check is asked on entering each wizard step; a table picked on Data that is no longer readable shows the access note (Request Access, Leave them out) on the next step, before Start.
// The revocation is mocked on /api/run/check only after the person leaves Data (the real grant stays; the walk identity cannot grant and revoke mid-walk).
// Usage: --catalog C --schema S --table C.S.T (a table both the walk identity and the App can read) --unreadable C.S.T2 (a table the walk identity cannot read, shown No access on Data)
import { checks, main } from './rowwalk.mjs';
import { tickTables } from './walkpick.mjs';
export const spec = {
  id: 'REQ-AUD-04', title: 'Wizard: a table that became unreadable after Data shows the access note on the next step', needs: ['catalog', 'schema', 'table'],
  route: () => '/#/home',
  async steps(page, a) {
    const settle = (ms) => page.waitForTimeout(ms);
    a.obs = { revoke: false, checks: 0 };
    await page.route('**/api/run/check', async (route) => {
      a.obs.checks += 1;
      if (a.obs.revoke) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ error: 'You can no longer read some tables.', unreadable_all: [a.table] }) });
      return route.continue();
    });
    console.log('ASSETS', (await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()))).join(' '));
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(3000);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(2000);
    await page.getByLabel('Business Name', { exact: true }).fill('Access walk');
    const next = async () => { const b = page.getByRole('button', { name: /^Next/ }).first(); for (let k = 0; k < 60 && (await b.isDisabled()); k++) await settle(1000); await b.click(); await settle(2500); };
    if (await page.locator('[data-wiz-path=discover]').count()) await page.locator('[data-wiz-path=discover]').click();
    await next();
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next(); }
    await page.locator('[data-wiz-step=data]').waitFor({ timeout: 60000 });
    await page.locator('[data-wiz-kind=choose]').click(); await settle(3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    await page.getByRole('button', { name: `Expand ${a.catalog}`, exact: true }).waitFor({ timeout: 120000 });
    await page.getByRole('button', { name: `Expand ${a.catalog}`, exact: true }).click(); await settle(3000);
    await page.getByRole('button', { name: new RegExp(`Expand .*${a.schema}$`) }).click(); await settle(4000);
    a.obs.dataNoteBefore = await page.locator('[data-data-access-note]').count();
    if (a.unreadable) a.obs.unreadableRow = (await page.locator(`[data-grid-row="${a.unreadable}"]`).innerText().catch(() => 'missing')).replace(/\s+/g, ' ');
    await tickTables(page, [a.table], a.unreadable || ''); await settle(3000); // waits for the schema's tables to load after Expand and names the cause when the row is missing or unpickable
    a.obs.dataNoteAfterPick = await page.locator('[data-data-access-note]').count();
    await page.screenshot({ path: `${process.env.WALK_OUT || '.'}/REQ-AUD-04_data_${page.viewportSize().width}.png` }).catch(() => {});
    a.obs.revoke = true; // the table becomes unreadable now
    await next(); // Data -> the next step: the run check is asked again
    for (let k = 0; k < 30 && !(await page.locator('[data-data-access-note]').count()); k++) await settle(1000);
    a.obs.step = await page.locator('[data-wiz-step]').first().getAttribute('data-wiz-step').catch(() => null);
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.obs.dataNoteBefore === 0, 'access note shown before any pick');
    c.ok(a.obs.step !== 'data', `still on the Data step (${a.obs.step})`);
    const note = page.locator('[data-data-access-note]');
    c.ok(await note.count() === 1, `no access note on the step after Data (step=${a.obs.step}, checks=${a.obs.checks})`);
    if (await note.count()) {
      const t = await note.innerText();
      c.ok(t.includes(a.table), `note does not name ${a.table}: ${t.replace(/\s+/g, ' ')}`);
      c.ok(await note.getByRole('button', { name: 'Leave them out' }).count() === 1, 'no Leave them out button');
      c.ok(await note.getByRole('button', { name: /Request Access/i }).count() >= 1, 'no Request Access button');
      console.log('NOTE', t.replace(/\s+/g, ' '), '| step', a.obs.step, '| unreadable row', a.obs.unreadableRow || 'n/a');
      await page.screenshot({ path: `${process.env.WALK_OUT || '.'}/REQ-AUD-04_note_${page.viewportSize().width}.png` }).catch(() => {});
      await note.getByRole('button', { name: 'Leave them out' }).click(); await page.waitForTimeout(1500);
      c.ok(await page.locator('[data-data-access-note]').count() === 0, 'note stays after Leave them out');
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
