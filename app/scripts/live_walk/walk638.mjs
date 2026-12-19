// REQ-638: every excluded item shows why it was left out; moving one left-out schema (or table) moves only it and never empties the list; nothing excluded says why in one line.
// Usage: --catalog <catalog to tick>. When the classifier leaves nothing out, the walk excludes one schema itself first, so the move and the reason are still checked.
import { checks, main } from './rowwalk.mjs';
import { reach } from './wk58lib.mjs';
const items = (page, side) => page.locator(`[data-tree-list="${side}"] [data-tree-item]`);
export const spec = {
  id: 'REQ-638', title: 'Classify: each excluded item says why; moving one left-out schema moves only it', needs: ['catalog'],
  route: () => '/#/home',
  async steps(page, a) {
    const d = await reach(page, a, 'tree');
    a.served = a.served || [];
    a.outAtStart = await items(page, 'out').count();
    a.emptyLine = a.outAtStart === 0 ? ((await d.locator('[data-tree-out-empty]').innerText().catch(() => '')).trim()) : '';
    if (a.outAtStart === 0) {
      // Leave one Included schema out ourselves: the Excluded list must then show it, with a reason.
      const schema = d.locator('[data-tree-list="in"] [data-tree-item]').filter({ has: d.locator('xpath=.') });
      const fqns = await d.locator('[data-tree-list="in"] [data-tree-item]').evaluateAll((els) => els.map((e) => e.getAttribute('data-tree-item')));
      a.pick = fqns.find((f) => f.split('.').length === 2) || fqns[0];
      await d.locator(`[data-tree-list="in"] input[aria-label="Select ${a.pick}"]`).check();
      await d.getByRole('button', { name: 'Exclude selected' }).click();
      await page.waitForTimeout(500);
    }
    const out = await d.locator('[data-tree-list="out"] [data-tree-item]').evaluateAll((els) => els.map((e) => ({ fqn: e.getAttribute('data-tree-item'), reason: (e.querySelector('[data-tree-reason]')?.textContent || '').trim() })));
    a.outRows = out;
    // Move ONE excluded schema back in: only it (and its own tables) leave Excluded.
    const schemas = out.filter((r) => r.fqn.split('.').length === 2);
    a.target = (schemas[0] || out[0] || {}).fqn;
    a.outBefore = out.length;
    a.outSchemasBefore = schemas.length;
    if (a.target) {
      await d.locator(`[data-tree-list="out"] input[aria-label="Select ${a.target}"]`).check();
      await d.getByRole('button', { name: 'Include selected' }).click();
      await page.waitForTimeout(500);
      const left = await d.locator('[data-tree-list="out"] [data-tree-item]').evaluateAll((els) => els.map((e) => e.getAttribute('data-tree-item')));
      a.outAfter = left;
      a.stillOut = left.filter((f) => f.split('.').length === 2).length;
      a.targetIn = await d.locator(`[data-tree-list="in"] [data-tree-item="${a.target}"]`).count();
      a.listVisible = await d.locator('[data-tree-list="out"]').isVisible();
    }
    await page.waitForTimeout(400);
  },
  async expect(page, a) {
    const c = checks();
    console.log('R638', JSON.stringify({ served: a.served, outAtStart: a.outAtStart, emptyLine: a.emptyLine, pick: a.pick, outRows: a.outRows, target: a.target, outAfter: a.outAfter, stillOut: a.stillOut, targetIn: a.targetIn }));
    if (a.outAtStart === 0) c.ok(/because/i.test(a.emptyLine) && a.emptyLine.length > 15, `empty Excluded does not say why in one line: "${a.emptyLine}"`);
    c.ok((a.outRows || []).length > 0, 'Excluded has no items to check');
    for (const r of a.outRows || []) c.ok(r.reason.length > 3, `excluded ${r.fqn} shows no reason`);
    c.ok(!!a.target && a.targetIn === 1, `moving ${a.target} did not put it in Included`);
    c.ok(a.outAfter && a.outAfter.length >= a.outBefore - 1 - (a.outRows.filter((r) => r.fqn.startsWith(a.target + '.')).length), `Excluded lost more than the moved item: ${a.outBefore} -> ${(a.outAfter || []).length}`);
    c.ok(a.outSchemasBefore < 2 || a.stillOut === a.outSchemasBefore - 1, `other excluded schemas disappeared: ${a.outSchemasBefore} -> ${a.stillOut}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
