// REQ-AUD-03 matrix cell probe on the Start wizard Data step (no Discover run needed): for one fixture schema the App principal reads only in part or not at all,
// every unreadable table is named in the picker (with "Show tables I can't read yet") and a Request Access button or a named reason shows; readable tables stay listed.
// Usage: --cell <id> --schema <catalog.schema> --unreadable <table,table> (short names; may be empty for a control) --readable <table,table>
import { writeFileSync } from 'node:fs';
import { checks, main } from './rowwalk.mjs';
// argv read here (not via walklib.mjs, which needs playwright) so the dry-run test can import this spec.
const argv = process.argv.slice(2);
const A = Object.fromEntries(argv.flatMap((x, i) => (x.startsWith('--') ? [[x.slice(2), argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true]] : [])));
const split = (s) => String(s || '').split(',').filter(Boolean);
export const spec = {
  id: `REQ-AUD-03_${A.cell || 'cell'}`, title: `Data step: unreadable tables named with Request Access or a reason (${A.cell || 'cell'})`, needs: ['cell', 'schema'],
  route: () => '/',
  async steps(page, a) {
    const [cat, sch] = String(a.schema).split('.');
    const dr = await page.request.get(page.url().replace(/#.*$/, '').replace(/\/$/, '') + '/api/defaults').catch(() => null);
    writeFileSync(`${a.out}/defaults_${a.cell}.txt`, dr ? `${dr.status()} ${(await dr.text()).slice(0, 4000)}` : 'no response');
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await page.waitForTimeout(3000);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await page.waitForTimeout(2000);
    await page.getByLabel('Business Name', { exact: true }).fill('Live walk');
    const next = async () => { const b = page.getByRole('button', { name: 'Next', exact: true }); for (let k = 0; k < 60 && (await b.isDisabled()); k++) await page.waitForTimeout(2000); await b.click(); await page.waitForTimeout(2500); };
    await next();
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next(); }
    await page.locator('[data-wiz-kind=choose]').click(); await page.waitForTimeout(3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    const show = page.getByLabel(/Show tables I can't read yet/);
    if (await show.count()) { if (await show.isChecked()) await show.uncheck(); }
    const open = async () => {
      const c = page.getByRole('button', { name: `Expand ${cat}`, exact: true });
      if (await c.count()) { await c.click(); await page.waitForTimeout(2000); await page.getByText(/^Loading/).first().waitFor({ state: 'hidden', timeout: 180000 }).catch(() => {}); }
      const s = page.getByRole('button', { name: new RegExp(`Expand .*${sch}$`) });
      if (await s.count()) { await s.first().click(); await page.waitForTimeout(2000); await page.getByText(/^Loading/).first().waitFor({ state: 'hidden', timeout: 180000 }).catch(() => {}); }
    };
    await open();
    a._default = await page.locator('body').innerText();
    if (await show.count()) { await show.check(); await page.waitForTimeout(5000); }
    await open();
    a._all = await page.locator('body').innerText();
    a._hasRequest = await page.getByRole('button', { name: /^Request Access$/ }).count();
    writeFileSync(`${a.out}/${spec.id}_default.txt`, a._default.slice(0, 20000));
    writeFileSync(`${a.out}/${spec.id}_showall.txt`, a._all.slice(0, 20000));
  },
  async expect(page, a) {
    const c = checks();
    for (const t of split(a.unreadable)) c.ok(a._all.includes(t), `unreadable table ${t} is not named in the picker even with "Show tables I can't read yet" (silent empty)`);
    for (const t of split(a.readable)) c.ok(a._default.includes(t), `readable table ${t} is not listed`);
    if (split(a.unreadable).length) c.ok(a._hasRequest > 0 || /cannot read|can't read|need access|no access|not readable/i.test(a._all), 'neither a Request Access button nor a named reason is shown for the unreadable tables');
    return c.failures;
  },
};
main(spec, import.meta.url);
