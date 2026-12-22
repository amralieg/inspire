const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const I = require('../lib/inspireImplement');

const REAL = path.join(__dirname, '..', 'lib', 'implementOutputLabels.json');
const parked = (labels) => labels.app === 'App' && Object.values(labels).every((v) => !/agentic/i.test(v));
const planted = (mutate) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsl3a-'));
  const file = path.join(dir, 'labels.json');
  fs.writeFileSync(file, JSON.stringify(mutate(JSON.parse(fs.readFileSync(REAL, 'utf8')))));
  const labels = JSON.parse(fs.readFileSync(file, 'utf8'));
  fs.rmSync(dir, { recursive: true });
  return labels;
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
