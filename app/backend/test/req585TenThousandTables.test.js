const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../lib/appTableLabels');

const SCHEMAS = 20;
const PER = 500;
const scope = () => ({
  catalogs: [{ name: 'main', comment: '' }],
  schemasOf: async () => Array.from({ length: SCHEMAS }, (_, i) => ({ name: `s${i}`, comment: '' })),
  tablesOf: async (cat, schema) => Array.from({ length: PER }, (_, i) => ({ fqn: `${cat}.${schema}.t${i}`, comment: '', columns: [{ name: 'c', type: 'string' }] })),
});
const model = (delayMs) => async ({ prompt }) => {
  await new Promise((r) => setTimeout(r, delayMs));
  const lines = [...prompt.matchAll(/^(\d+)\. (\S+)/gm)];
  if (/<p\|d>\|<t\|m\|r\|x>/.test(prompt)) return lines.map(([, n]) => `${n}|p|t`).join('\n');
  return lines.map(([, n]) => `${n}|p`).join('\n');
};

test('REQ-585 ruling 2: a 10,000-table scope is fully labelled well inside the 60 s budget and is not partial', async () => {
  const started = Date.now();
  const out = await L.labelScope({ ...scope(), model: 'system.ai.claude-haiku-4-5', callModel: model(5), deadlineAt: started + 55000 });
  assert.equal(out.total, SCHEMAS * PER);
  assert.equal(out.labelled, 10000);
  assert.equal(out.partial, false);
  assert.ok(Date.now() - started < 55000);
  assert.equal(out.rows.filter((r) => r.level === 'table').length, 10000);
});

test('REQ-585 ruling 2: when the deadline passes first the run is labelled partial, keeps what is labelled and leaves the rest to the agent', async () => {
  const started = Date.now();
  const out = await L.labelScope({ ...scope(), model: 'system.ai.claude-haiku-4-5', callModel: model(40), deadlineAt: started + 150 });
  assert.equal(out.total, 10000);
  assert.ok(out.partial, 'partial');
  assert.ok(out.labelled < out.total, `${out.labelled} of ${out.total}`);
  assert.equal(out.rows.filter((r) => r.level === 'table').length, out.labelled, 'every label kept is written');
  assert.ok(out.errors.some((e) => /deadline/.test(e)), 'the deadline is named');
});

test('REQ-585 ruling 9: the wizard gets n of N while labelling, N the whole scope, n rising to the labelled count', async () => {
  const seen = [];
  const out = await L.labelScope({ ...scope(), model: 'system.ai.claude-haiku-4-5', callModel: model(2), onProgress: (p) => seen.push(p) });
  assert.deepEqual(seen[0], { done: 0, total: 10000 });
  assert.ok(seen.every((p) => p.total === 10000));
  assert.ok(seen.every((p, i) => i === 0 || p.done >= seen[i - 1].done), 'n never goes down');
  assert.equal(seen.at(-1).done, out.labelled);
  assert.ok(seen.length > 2, 'progress moves during the run, not only at its ends');
});
