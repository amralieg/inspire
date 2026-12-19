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
    // Move ONE excluded item (a schema when one is left out, else a table) back in: only it (and its own tables) leave Excluded; the rest stay and the Included total grows.
    const schemas = out.filter((r) => r.fqn.split('.').length === 2);
    a.target = (schemas[0] || out[0] || {}).fqn;
    a.outBefore = out.length;
    a.totalsBefore = (await d.locator('[data-tree-totals]').innerText()).trim();
    if (a.target) {
      await d.locator(`[data-tree-list="out"] input[aria-label="Select ${a.target}"]`).check();
      await d.getByRole('button', { name: 'Include selected' }).click();
      await page.waitForTimeout(500);
      a.outAfter = await d.locator('[data-tree-list="out"] [data-tree-item]').evaluateAll((els) => els.map((e) => e.getAttribute('data-tree-item')));
      a.totalsAfter = (await d.locator('[data-tree-totals]').innerText()).trim();
      a.targetStillOut = a.outAfter.includes(a.target);
    }
    // And a whole schema: leave one Included schema out; it must show in Excluded with a reason, and bringing it back leaves the other excluded items alone.
    const inAll = await d.locator('[data-tree-list="in"] [data-tree-item]').evaluateAll((els) => els.map((e) => e.getAttribute('data-tree-item')));
    a.schema = inAll.find((f) => f.split('.').length === 2);
    if (a.schema) {
      const keep = await d.locator('[data-tree-list="out"] [data-tree-item]').evaluateAll((els) => els.map((e) => e.getAttribute('data-tree-item')));
      await d.locator(`[data-tree-list="in"] input[aria-label="Select ${a.schema}"]`).check();
      await d.getByRole('button', { name: 'Exclude selected' }).click();
      await page.waitForTimeout(500);
      a.schemaReason = await d.locator(`[data-tree-list="out"] [data-tree-item="${a.schema}"] [data-tree-reason]`).first().innerText().catch(() => '');
      await d.locator(`[data-tree-list="out"] input[aria-label="Select ${a.schema}"]`).check();
      await d.getByRole('button', { name: 'Include selected' }).click();
      await page.waitForTimeout(500);
      const back = await d.locator('[data-tree-list="out"] [data-tree-item]').evaluateAll((els) => els.map((e) => e.getAttribute('data-tree-item')));
      a.schemaLost = keep.filter((f) => !back.includes(f));
      a.schemaStillOut = back.includes(a.schema);
    }
    await page.waitForTimeout(400);
  },
  async expect(page, a) {
    const c = checks();
    console.log('R638', JSON.stringify({ served: a.served, outAtStart: a.outAtStart, emptyLine: a.emptyLine, pick: a.pick, nReasons: (a.outRows || []).filter((r) => r.reason).length, nOut: (a.outRows || []).length, sample: (a.outRows || [])[0], target: a.target, outAfter: (a.outAfter || []).length, totals: [a.totalsBefore, a.totalsAfter], schema: a.schema, schemaReason: a.schemaReason, schemaLost: a.schemaLost, schemaStillOut: a.schemaStillOut }));
    if (a.outAtStart === 0) c.ok(/because/i.test(a.emptyLine) && a.emptyLine.length > 15, `empty Excluded does not say why in one line: "${a.emptyLine}"`);
    c.ok((a.outRows || []).length > 0, 'Excluded has no items to check');
    for (const r of a.outRows || []) c.ok(r.reason.length > 3, `excluded ${r.fqn} shows no reason`);
    c.ok(!!a.target && !a.targetStillOut, `moving ${a.target} left it in Excluded`);
    const gone = (a.outRows || []).filter((r) => r.fqn === a.target || r.fqn.startsWith(a.target + '.')).length;
    c.ok(a.outAfter && a.outAfter.length === a.outBefore - gone, `Excluded went ${a.outBefore} -> ${(a.outAfter || []).length}, expected only ${gone} to leave`);
    c.ok(a.totalsAfter !== a.totalsBefore, `totals did not change: ${a.totalsAfter}`);
    if (a.schema) {
      c.ok(/\S{4,}/.test(a.schemaReason || ''), `excluded schema ${a.schema} shows no reason`);
      c.ok(!a.schemaStillOut && (a.schemaLost || []).length === 0, `bringing ${a.schema} back changed other excluded items: lost ${(a.schemaLost || []).join(',')}`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
