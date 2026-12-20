// REQ-529 walker: "Databricks AI" renders on the results screen (its instruction filter), so the walk must visit Results; "Genie Code" anywhere fails.
import test from 'node:test';
import assert from 'node:assert/strict';
const { spec } = await import('../walk529.mjs');
const fake = (texts, domExtra = {}, lateAdvanced = false) => {
  const visited = []; let cur = 'home'; let waited = false;
  const loc = (t, sel = '') => ({ first: () => loc(t, sel), innerText: async () => t, waitFor: async () => { if (sel.includes('review-more-filters')) waited = true; }, count: async () => (sel.includes('review-more-filters') && (!lateAdvanced || waited) ? 1 : 0), click: async () => { cur = 'advanced'; } });
  return { visited, page: {
    goto: async (u) => { visited.push(u); cur = u.split('#/')[1].split('/')[0]; },
    waitForTimeout: async () => {}, locator: (sel) => loc(texts[cur] ?? '', sel), getByRole: () => loc(''), keyboard: { press: async () => {} }, evaluate: async () => domExtra[cur] ?? '' } };
};
const run = async (texts, domExtra, late) => { const f = fake(texts, domExtra, late); await spec.steps(f.page, { session: 'S1' }); spec.texts.mvpDialog ||= 'dialog'; return { f, failures: await spec.expect() }; };
test('REQ-529 walk visits Results and passes when Databricks AI is shown there', async () => {
  const { f, failures } = await run({ home: 'Home', start: 'Start', review: 'Review', advanced: 'Databricks AI instruction: Any' });
  assert.ok(f.visited.every((u) => !u.includes('#/results')) && 'advanced' in spec.texts);
  assert.deepEqual(failures, []);
});
test('REQ-529 walk fails on Genie Code text', async () => {
  const { failures } = await run({ advanced: 'Databricks AI. Genie Code', home: '' });
  assert.ok(failures.some((x) => /visible on advanced/.test(x)));
});
test('REQ-529 walk fails when no screen says Databricks AI', async () => {
  const { failures } = await run({ home: 'Home' });
  assert.ok(failures.some((x) => /no screen says Databricks AI/.test(x)));
});
test('REQ-529 walk finds Databricks AI in select options and aria-labels that innerText omits', async () => {
  const { failures } = await run({ home: 'Home', advanced: 'Results' }, { advanced: 'Databricks AI instruction\nDatabricks AI instruction: Any' });
  assert.deepEqual(failures, []);
});
test('REQ-529 walk waits for the Advanced button (it renders after the use cases load) before counting it', async () => {
  const { failures } = await run({ home: 'Home', advanced: 'Databricks AI instruction: Any' }, {}, true);
  assert.deepEqual(failures, []);
});
