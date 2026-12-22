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

test('REQ-1169: the W03 row title counts the tables the walk was given, not a fixed number', () => {
  const walk125 = fs.readFileSync(path.join(root, 'scripts/live_walk/walk125.mjs'), 'utf8');
  for (const source of [journey, walk125]) {
    const title = source.split('\n').find((l) => l.includes("'W03_data'"));
    assert.doesNotMatch(title, /pick \d+ tables/);
    assert.match(title, /\$\{TABLES\.length\}/);
  }
});
