// REQ-538: "Help me choose": business questions, the use-case count falls with each answer, Done shows the narrowed list, start over shows all.
// Row proof that runs the code path (lib/helpMeChoose.js) on the real module and on a copy with a planted bug.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const APP = new URL('../../../', import.meta.url).pathname;
const FILE = 'frontend/src/lib/helpMeChoose.js';

async function load(from, to) {
  if (!from) return import(pathToFileURL(join(APP, FILE)).href);
  const root = mkdtempSync(join(tmpdir(), 'mut538-'));
  cpSync(join(APP, 'frontend/src/lib'), join(root, 'frontend/src/lib'), { recursive: true });
  cpSync(join(APP, 'shared'), join(root, 'shared'), { recursive: true });
  const path = join(root, FILE);
  const text = readFileSync(path, 'utf8');
  assert.ok(text.includes(from), `mutation target present: ${from}`);
  writeFileSync(path, text.replace(from, to));
  return import(pathToFileURL(path).href);
}

const row = (no, goals, domain, type) => ({ No: no, Name: `Case ${no}`, _domain: domain, 'Strategic Goals Alignment': goals, Sponsor: 'S', Type: type, 'Time to Value': '4', 'Data Availability': '4', 'Team Skills': '4' });
const FIX = [row('1', 'Grow', 'Area A', 'Opportunity'), row('2', 'Grow', 'Area A', 'Risk'), row('3', 'Save', 'Area B', 'Opportunity'), row('4', 'Save', 'Area B', 'Problem'), row('5', 'Comply', 'Area B', 'Risk')];

function proof(m) {
  const base = m.wizardSteps(FIX, {});
  assert.equal(base.length, 6, 'six business questions');
  assert.equal(base[0].after, 5, 'unanswered: all use cases');
  const one = m.wizardSteps(FIX, { goals: ['grow'] });
  assert.equal(one[0].after, 2, 'the count falls after the first answer');
  const two = m.wizardSteps(FIX, { goals: ['grow'], domain: ['area a'] });
  assert.equal(two[1].after, 2);
  assert.deepEqual(m.pickedAfter(FIX, { goals: ['save'] }).map((u) => u.No), ['3', '4'], 'Done shows the narrowed list');
  assert.equal(m.pickedAfter(FIX, {}).length, 5, 'start over shows all use cases');
  assert.equal(m.trailOf(one, { goals: ['grow'] })[0].count, 2, 'the trail names the count each answer left');
}

test('REQ-538 must-keep: the real helpMeChoose.js narrows the count per answer and restores all on start over', async () => {
  proof(await load());
});

test('REQ-538 must-fail: answers that no longer narrow the list are caught', async () => {
  const bad = await load('if (!skipped && keys.length) current = current.filter((uc) => matchesAny(all, keys, uc));', 'if (!skipped && keys.length) current = current;');
  assert.throws(() => proof(bad));
});

test('REQ-538 call site: ResultsPage.jsx mounts HelpMeChoose, which reads the wizard logic', () => {
  assert.match(readFileSync(join(APP, 'frontend/src/components/HelpMeChoose.jsx'), 'utf8'), /wizardSteps/);
  assert.match(readFileSync(join(APP, 'frontend/src/pages/ResultsPage.jsx'), 'utf8'), /<HelpMeChoose/);
});
