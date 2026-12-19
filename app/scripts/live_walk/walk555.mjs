// REQ-555: the Generate docs > Excel step groups its columns (group tick all / some / none, column ticks under it); served asset hash = build.
// Usage: [--demo <showcase id>] (default kinds-retail), or --session <run id>; [--build <index asset hash, e.g. index-BWby2VSo.js>].
import { checks, main } from './rowwalk.mjs';
import { DOCS_BUTTON } from './fixture.mjs';
const checked = (loc) => loc.getAttribute('aria-checked');
export const spec = {
  id: 'REQ-555', title: 'Excel step: group ticks with column ticks; served assets match the build',
  route: (a) => (a.session ? `/#/review/${a.session}` : `/#/demo/${a.demo || 'kinds-retail'}/review`),
  async steps(page, a) {
    a.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[href]')].map((e) => e.getAttribute('src') || e.getAttribute('href')).filter((s) => /assets\//.test(s)));
    console.log('ASSETS ' + a.assets.join(' '));
    // The read-only demo has no row checkboxes (no tracking ids): open the dialog from the first row's own Generate docs button.
    const pick = page.getByRole('checkbox', { name: /^Select / }).first();
    if (await pick.waitFor({ state: 'visible', timeout: 30000 }).then(() => true, () => false)) {
      const all = page.getByRole('checkbox', { name: 'Select all', exact: true }).first();
      if ((await all.isChecked().catch(() => false)) === false) await all.click();
      await page.getByRole('button', { name: DOCS_BUTTON }).first().click();
    } else {
      await page.getByRole('button', { name: /^(Re-generate|Generate) docs$/ }).first().click();
    }
    const dialog = page.getByRole('dialog', { name: /Generate documents/ });
    await dialog.waitFor({ timeout: 20000 });
    for (let i = 0; i < 6; i += 1) {
      if ((await dialog.locator('[data-docs-page]:visible').first().getAttribute('data-docs-page')) === 'columns') break;
      await dialog.getByRole('button', { name: /^Next/ }).click();
    }
    a.groups = await dialog.locator('[data-doc-group]').count();
    const first = dialog.locator('[data-doc-group]').first();
    const gid = await first.getAttribute('data-doc-group');
    const cols = dialog.locator(`[data-doc-group-box="${gid}"] [data-doc-column]`);
    a.cols = await cols.count();
    if ((await checked(first)) !== 'false') await first.click();
    if ((await checked(first)) !== 'false') await first.click();
    a.none = [await checked(first), (await cols.evaluateAll((l) => l.map((x) => x.getAttribute('aria-checked')))).join(',')];
    await cols.first().click();
    a.some = await checked(first);
    await first.click();
    a.all = [await checked(first), (await cols.evaluateAll((l) => l.map((x) => x.getAttribute('aria-checked')))).join(',')];
    console.log('STATE ' + JSON.stringify({ groups: a.groups, cols: a.cols, none: a.none, some: a.some, all: a.all }));
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.groups >= 3, `group ticks=${a.groups}`);
    c.ok(a.cols >= 1, 'group lists no columns');
    c.ok(a.none?.[0] === 'false' && !/true|mixed/.test(a.none[1]), `none state ${a.none}`);
    c.ok(a.some === 'mixed', `one column ticked: group is ${a.some}`);
    c.ok(a.all?.[0] === 'true' && !/false|mixed/.test(a.all[1]), `all state ${a.all}`);
    if (a.build) c.ok((a.assets || []).some((s) => s.includes(a.build)), `served assets ${a.assets} lack build ${a.build}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
