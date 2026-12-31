// REQ-189 W09 (triage189): the time-to-first-use-case walk must count the cards the Monitoring board draws
// (ArrivingNow, data-live-use-case), not the Results list rows (data-use-case-row), which exist only after the run ends.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const journey = fs.readFileSync(path.join(root, 'scripts/live_walk/journey.mjs'), 'utf8');
const board = fs.readFileSync(path.join(root, 'frontend/src/components/monitor/ArrivingNow.jsx'), 'utf8');

test('W09 ttfuc counts the Monitoring board cards', () => {
  const block = journey.slice(journey.indexOf('if (a.ttfuc)'), journey.indexOf('meta.ttfucSeconds'));
  assert.match(board, /data-live-use-case/);
  assert.match(block, /\[data-live-use-case\]/);
  assert.doesNotMatch(block, /data-use-case-row/);
});

test('REQ-1244 the review walk finds the Calculate value button by its name with the leading plus', () => {
  const valueBox = fs.readFileSync(path.join(root, 'frontend/src/components/ValueBox.jsx'), 'utf8');
  assert.match(valueBox, /<span[^>]*>\+<\/span>\s*<span[^>]*>Calculate value<\/span>/);
  const calls = journey.match(/name: [^}]*Calculate value[^}]*\}/g) || [];
  assert.ok(calls.length >= 1);
  for (const c of calls) assert.doesNotMatch(c, /\/\^Calculate value\//, c);
  const re = new RegExp('^\\+?\\s*Calculate value');
  assert.ok(re.test('+ Calculate value at stake'));
});
