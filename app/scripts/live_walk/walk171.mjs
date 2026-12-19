// REQ-171: a row filter picked on a categorical column shows on the use case page (Data Filters line) and its column is named in the use case Excel.
// Usage: --session <id> [--expect-filter "region=all except zz"] [--database cat.schema] [--warehouse ID] [--column region]. Opens the Review list, opens the first use case, reads its Data Filters text, then generates the Excel and reads the header row.
import { readFileSync } from 'node:fs';
import { checks, main } from './rowwalk.mjs';
import { openDialog, readXlsx } from './c104lib.mjs';
import { dataFiltersProblem } from './dataFiltersCheck.mjs';
export const spec = {
  id: 'REQ-171', title: 'Row filter column shows on the use case page and in the Excel', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    // Evidence of what the server sends: each use case's tables and the Data Filters the App computed for it (the Review list and the Excel read this same field).
    a.api = await page.evaluate(async ([sid, db, wh]) => {
      const r = await fetch(`/api/inspire/usecases?session_id=${sid}&inspire_database=${encodeURIComponent(db)}&warehouse_id=${wh}`);
      if (!r.ok) return { status: r.status, body: (await r.text()).slice(0, 300) };
      const j = await r.json();
      return (j.usecases || []).map((u) => ({ id: u.id, primary: u.primary_table, involved: u.tables_involved, filters: u.data_filters }));
    }, [a.session, a.database || 'amrali_wwi._inspire', a.warehouse || '0ece1cdc84e98661']).catch((e) => ({ error: String(e.message).slice(0, 200) }));
    console.log('REQ171 api', JSON.stringify(a.api).slice(0, 3000));
    const row = page.locator('[data-use-case-row]').first();
    await row.waitFor({ timeout: 90000 });
    await row.click(); await page.waitForTimeout(3000);
    const sel = page.locator('[data-data-filters], [data-use-case-data-filters]');
    await sel.first().waitFor({ state: 'attached', timeout: 20000 }).catch(() => {});
    a.texts = await sel.allInnerTexts();
    await sel.first().scrollIntoViewIfNeeded().catch(() => {});
    a.shotReady = true;
    await page.screenshot({ path: `${a.out}/shots/REQ-171_page_${page.viewportSize().width}.png` }).catch(() => {});
    await page.keyboard.press('Escape').catch(() => {});
    const dialog = await openDialog(page);
    for (const k of ['PDF', 'PowerPoint', 'Word', 'Infographic']) { const cb = dialog.getByRole('checkbox', { name: new RegExp(k, 'i') }).first(); if (await cb.count() && await cb.isChecked().catch(() => false)) await cb.click().catch(() => {}); }
    for (let i = 0; i < 12; i += 1) { const g = dialog.getByRole('button', { name: /Generate \d+ files?/ }); if (await g.count()) break; await dialog.getByRole('button', { name: /^Next/ }).click(); }
    await dialog.getByRole('button', { name: /Generate \d+ files?/ }).click();
    const dl = page.getByRole('button', { name: /^Download .*\.xlsx/ }).first();
    await dl.waitFor({ timeout: 240000 });
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), dl.click()]);
    a.x = readXlsx(readFileSync(await download.path()));
    console.log('REQ171 texts', JSON.stringify(a.texts), 'xlsx', JSON.stringify(a.x).slice(0, 2500));
  },
  async expect(page, a) {
    const c = checks();
    const p = dataFiltersProblem(a.texts, a['expect-filter'] || 'region=all except zz'); c.ok(!p, p);
    const col = String(a.column || 'region').toLowerCase();
    const heads = Object.values(a.x || {}).flatMap((s) => (s && s.headers) || []).map((h) => String(h).toLowerCase());
    c.ok(heads.some((h) => h.includes(col)), `Excel has no "${col}" column; headers ${JSON.stringify(heads)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
