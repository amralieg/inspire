// REQ-119: Launch > Advanced Settings has a collapsed "Focus on part of your data" (Data Filters) section that lists every picked table with
// column filters and row filters, and a "Name the use cases for" label with its text; a brand filter prefills the label.
// Usage: --catalog C --schema S --tables t1,t2 --column brand --value Acme   (tables are names inside C.S; the walk SP and the App must read them)
import { checks, main } from './rowwalk.mjs';

export const spec = {
  id: 'REQ-119', title: 'Launch Advanced: collapsed Data Filters, per-table column and row filters, use case label', needs: ['catalog', 'schema', 'tables'],
  route: () => '/#/launch',
  async steps(page, a) {
    const adv = page.getByRole('button', { name: /^Advanced Settings/ }).first();
    await adv.waitFor({ state: 'visible', timeout: 60000 });
    if ((await adv.getAttribute('aria-expanded')) === 'false') await adv.click();
    await page.waitForTimeout(1000);
    // pick the tables through the catalog browser
    const browse = page.getByRole('button', { name: /Browse catalogs|Hide catalog browser/ }).first();
    if (/Browse catalogs/.test(await browse.innerText())) await browse.click();
    // the picker rows are buttons (title = name), not labels with a checkbox
    const pick = async (label) => { const b = page.locator('[data-picker-list] button[title]').filter({ hasText: new RegExp(`^\\s*(?:[\\w-]+\\.)*${label}\\s*$`) }).first(); await b.waitFor({ state: 'visible', timeout: 60000 }); await b.click({ timeout: 8000 }); await page.waitForTimeout(1500); };
    await pick(a.catalog); await pick(a.schema);
    for (const t of String(a.tables).split(',').filter(Boolean)) await pick(t);
  },
  async expect(page, a) {
    const c = checks(); const shot = async (n) => page.screenshot({ path: `${a.out}/shots/REQ-119_${n}_${page.viewportSize().width}.png` }).catch(() => {});
    const tables = String(a.tables).split(',').filter(Boolean);
    const col = a.column || 'brand'; const val = a.value || 'Acme';
    const sec = page.locator('[data-testid="launch-data-filters"]'); const head = sec.locator('button[aria-expanded]').first();
    c.ok(await sec.count() === 1, 'Data Filters section [data-launch-data-filters] not on the Launch page');
    if (!await sec.count()) return c.failures;
    // 1. collapsed by default
    c.ok((await head.getAttribute('aria-expanded')) === 'false', 'A1: the Data Filters section is not collapsed by default');
    c.ok(/Focus on part of your data/.test(await head.innerText()), 'A1: section header text missing');
    await shot('A1_collapsed');
    // 2. expand: every picked table listed with column and row filter controls
    await head.click(); await page.waitForTimeout(1500);
    await page.getByRole('radio', { name: /^Set filters by hand/ }).click({ timeout: 15000 }).catch(() => c.ok(false, 'A2: radio "Set filters by hand" missing'));
    await page.waitForTimeout(1500);
    const body = await sec.innerText();
    for (const t of tables) c.ok(body.includes(t), `A2: picked table ${t} not listed in the section`);
    await page.getByLabel('Search column names', { exact: true }).fill(col).catch(() => c.ok(false, 'A2: column search box missing'));
    await page.waitForTimeout(4000);
    const colBtns = await page.getByRole('checkbox', { name: new RegExp(`^Read ${col} in `) }).count();
    c.ok(colBtns >= 1, `A3: no column filter (Read ${col} in ...) for the picked tables`);
    const rowBtn = page.getByRole('button', { name: new RegExp(`^Row filter on ${col}`) }).first();
    if (!await c.visible(rowBtn, `A4: no "Row filter on ${col}" button`)) { await shot('A4_fail'); return c.failures; }
    await shot('A2_expanded');
    // 3. add a row filter brand is <value>
    await rowBtn.click();
    await page.getByLabel(/^Value for /).first().fill(val);
    await page.getByRole('button', { name: 'Add value', exact: true }).click();
    await page.getByRole('button', { name: 'Add filter', exact: true }).click();
    await page.waitForFunction(() => /Your filters \(\d+\)/.test(document.body.innerText), null, { timeout: 30000 }).catch(() => c.ok(false, 'A4: "Your filters (n)" never appeared after Add filter'));
    const chips = Number(((await sec.innerText()).match(/Your filters \((\d+)\)/) || [])[1] || 0);
    c.ok(chips >= 1, `A4: row filter not added (chips ${chips})`);
    await shot('A4_row_filter');
    // 4. label: its own collapsed row; text prefilled from the filter value, editable
    const lab = page.locator('[data-testid="launch-use-case-label"]');
    const lh = lab.locator('button[aria-expanded]').first();
    if (await c.visible(lh, 'A5: "Name the use cases for" row missing')) {
      if ((await lh.getAttribute('aria-expanded')) === 'false') await lh.click();
      const inp = page.locator('[data-use-case-label-text]');
      const v = await inp.inputValue().catch(() => '');
      // REQ-125: only Row Groups prefill the label, never a typed row filter, so the field starts empty here.
      c.ok(v === '', `A5: a row filter must not prefill the label (${JSON.stringify(v)})`);
      await inp.fill(`Improve ${val} customer experience`);
      c.ok((await inp.inputValue()) === `Improve ${val} customer experience`, 'A5: label text not editable');
      c.ok((await lab.innerText()).includes(`Improve ${val}`), 'A5: label summary does not show the typed text');
      await shot('A5_label');
    }
    c.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'sideways scroll');
    return c.failures;
  },
};
main(spec, import.meta.url);
