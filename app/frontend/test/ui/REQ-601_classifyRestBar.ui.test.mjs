import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const table = (i, sorted) => ({ level: 'table', name: `t${i}`, fqn: `main.s.t${i}`, in: true, tables: 1, ...(sorted ? { reason: 'Business table (x)' } : { reason: 'Sorting…', pending: true }) });
const classify = (n, seen) => (app) => app.post('/api/inspire/scope/classify', async (req, res) => {
  seen.push(req.body);
  const picks = req.body.picks;
  if (picks) await sleep(400);
  const ids = picks ? picks.map((f) => Number(f.split('.t')[1])) : Array.from({ length: n }, (_, i) => i);
  res.json({ partial: true, partial_note: 'x', catalogs: [{ level: 'catalog', name: 'main', fqn: 'main', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: ids.length,
    children: [{ level: 'schema', name: 's', fqn: 'main.s', kind: 'business', in: true, reason: 'Business schema', tables: ids.length, children: ids.map((i, k) => table(i, picks ? k === 0 : false)) }] }] });
});

test('REQ-601: while Classify sorts the rest it shows a progress bar that fills as items are sorted, and names no duration', async () => {
  const seen = [];
  const ui = await openUi('wizStep', {}, '&step=tree', { mount: classify(6, seen) });
  try {
    const status = ui.page.locator('[data-wiz-step="tree"] [data-tree-resting]');
    await status.waitFor({ timeout: 15000 });
    const bar = status.getByRole('progressbar');
    assert.equal(await bar.getAttribute('aria-valuemax'), '6');
    const start = Number(await bar.getAttribute('aria-valuenow'));
    await until(async () => Number(await bar.getAttribute('aria-valuenow').catch(() => start)) > start, 'the bar fills', 15000);
    assert.doesNotMatch(await status.innerText(), /takes? a minute/i);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
