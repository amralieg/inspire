const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I = require('../lib/inspireImplement');

const REAL = path.join(__dirname, '..', 'lib', 'implementOutputLabels.json');
const parked = (labels) => labels.app === 'App' && Object.values(labels).every((v) => !/agentic/i.test(v));
const IMPLEMENT = require.resolve('../lib/inspireImplement');
const planted = (mutate) => {
  const saved = [require.cache[REAL], require.cache[IMPLEMENT]];
  const labels = mutate(JSON.parse(fs.readFileSync(REAL, 'utf8')));
  require.cache[REAL] = { id: REAL, filename: REAL, loaded: true, exports: labels };
  delete require.cache[IMPLEMENT];
  try {
    return require(IMPLEMENT).IMPLEMENT_OUTPUT_LABELS;
  } finally {
    saved.forEach((entry, i) => { const key = [REAL, IMPLEMENT][i]; if (entry) require.cache[key] = entry; else delete require.cache[key]; });
  }
};

test('D-SL-3A must-keep: the delivery output keeps the label App, as the table the backend serves', () => {
  assert.ok(parked(JSON.parse(fs.readFileSync(REAL, 'utf8'))));
  assert.ok(parked(I.IMPLEMENT_OUTPUT_LABELS));
});

test('D-SL-3A must-fail: a copy that renames App to Agentic App is caught', () => {
  assert.equal(parked(planted((l) => ({ ...l, app: 'Agentic App' }))), false);
});

test('D-SL-3A must-fail: an Agentic label on any other output is caught', () => {
  assert.equal(parked(planted((l) => ({ ...l, notebook: 'Agentic Notebook' }))), false);
});
