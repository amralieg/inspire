// REQ-529 walker: "Databricks AI" renders on the Results page (its instruction filter), so the walk must visit Results; "Genie Code" anywhere fails.
import test from 'node:test';
import assert from 'node:assert/strict';
const { spec } = await import('../walk529.mjs');
const fake = (texts) => {
  const visited = []; let cur = 'home';
  const loc = (t) => ({ first: () => loc(t), innerText: async () => t, waitFor: async () => {}, count: async () => 0 });
  return { visited, page: {
    goto: async (u) => { visited.push(u); cur = u.split('#/')[1].split('/')[0]; },
    waitForTimeout: async () => {}, locator: () => loc(texts[cur] ?? ''), getByRole: () => loc(''), keyboard: { press: async () => {} } } };
};
const run = async (texts) => { const f = fake(texts); await spec.steps(f.page, { session: 'S1' }); spec.texts.mvpDialog ||= 'dialog'; return { f, failures: await spec.expect() }; };
test('REQ-529 walk visits Results and passes when Databricks AI is shown there', async () => {
  const { f, failures } = await run({ home: 'Home', start: 'Start', review: 'Review', results: 'Databricks AI instruction: Any' });
  assert.ok(f.visited.some((u) => u.includes('#/results/S1')));
  assert.deepEqual(failures, []);
});
test('REQ-529 walk fails on Genie Code text', async () => {
  const { failures } = await run({ results: 'Databricks AI. Genie Code', home: '' });
  assert.ok(failures.some((x) => /visible on results/.test(x)));
});
test('REQ-529 walk fails when no screen says Databricks AI', async () => {
  const { failures } = await run({ home: 'Home' });
  assert.ok(failures.some((x) => /no screen says Databricks AI/.test(x)));
});
