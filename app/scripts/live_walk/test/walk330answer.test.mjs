// REQ-330: table innerText holds tabs and the answer streams; neither may fail or end the walk early.
import test from 'node:test'; import assert from 'node:assert/strict';
import { proseText, answerStable, servedAssets, checkAnswer, extractAnswer } from '../walk330Checks.mjs';

const tbl = 'Entity\tValue\nRetail\t1';
const read = (o) => ({ headers: ['Entity', 'Value'], rowCells: [2], tables: 1, text: 'Two rows.', ...o });
test('tabs inside a rendered table are not a tab-separated dump', () => {
  const text = `Two rows.\n${tbl}`;
  assert.deepEqual(checkAnswer({ ...read(), text: proseText(text, [tbl]) }), []);
});
test('a tab dump in the prose still fails', () => {
  const text = `a\tb\tc\n${tbl}`;
  assert.equal(checkAnswer({ ...read(), text: proseText(text, [tbl]) }).length, 1);
});
test('a growing table is not stable, two equal reads are', () => {
  assert.equal(answerStable(read(), read({ rowCells: [2, 2] })), false);
  assert.equal(answerStable(read(), read()), true);
  assert.equal(answerStable(null, read()), false);
  assert.equal(answerStable(read({ tables: 0 }), read({ tables: 0 })), false);
});
test('served assets come from the DOM and the network', async () => {
  const page = { evaluate: async () => ['/assets/index-AbC.js'] };
  assert.deepEqual(await servedAssets(page, ['https://x/assets/index-Zz_1.js?v=2', 'https://x/other.js']), ['index-AbC.js', 'index-Zz_1.js']);
});

test('extractAnswer returns the table texts so tabs in a table are stripped from the prose', () => {
  const mk = (it, extra = {}) => ({ innerText: it, ...extra });
  const th = [mk('Entity'), mk('Value')];
  const table = mk('Entity\tValue\nRetail\t1', { querySelectorAll: (q) => (q === 'thead th' ? th : [{ children: [1, 2] }]) });
  const log = mk('Two rows.\nEntity\tValue\nRetail\t1', { querySelectorAll: (q) => (q === 'table' ? [table] : []) });
  const ans = extractAnswer({ querySelector: () => log, body: log });
  assert.deepEqual(ans.tableTexts, [table.innerText]);
  assert.deepEqual(checkAnswer({ ...ans, text: proseText(ans.text, ans.tableTexts) }), []);
});
