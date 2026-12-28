'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const L = require('../lib/appTableLabels');

const APP = path.join(__dirname, '..', '..');
const PARAMS = { '02_inspire_database': 'main.inspire', '14_session_id': '7' };
const stuck = { log: () => {}, modelNames: () => new Promise(() => {}), listScope: async () => ({}), callModel: async () => '', run: async () => ({}) };

test('REQ-585 ruling 2: the labelling budget defaults to 60 s: nothing is cut at 59.9 s, the launch goes on at 60 s', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  let result;
  const p = L.labelBeforeLaunch(PARAMS, stuck).then((r) => { result = r; });
  t.mock.timers.tick(59999);
  await new Promise((r) => setImmediate(r));
  assert.equal(result, undefined, 'still labelling at 59.999 s');
  t.mock.timers.tick(1);
  await p;
  assert.deepEqual(result, { skipped: 'deadline' });
});

const walk = (dir, out = []) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === '.git' || e.name === 'docs') continue;
    const f = path.join(dir, e.name);
    if (e.isDirectory()) walk(f, out); else if (/\.(py|js|mjs|jsx|ipynb|json|yml)$/.test(e.name) && f !== __filename) out.push(f);
  }
  return out;
};

test('REQ-585 ruling 5: the shelved c32_pyids / c32_shellids "map old" half is in no code, test or notebook', () => {
  const hits = walk(APP).filter((f) => /c32_pyids|c32_shellids/.test(fs.readFileSync(f, 'utf8')));
  assert.deepEqual(hits, []);
});

test('REQ-585 ruling 6: the per-piece match review (evidence, gap, keep/drop) is in the run results panel and in no wizard step', () => {
  const src = (f) => fs.readFileSync(path.join(APP, 'frontend', 'src', 'components', f), 'utf8');
  const piece = /evidence|MATCH_DECISIONS|onChoose/;
  assert.match(src('match/MatchResultsPanel.jsx'), piece);
  for (const f of ['startWizard/MatchReviewStep.jsx', 'startWizard/MatchUseCasesStep.jsx']) assert.doesNotMatch(src(f), piece, f);
});
