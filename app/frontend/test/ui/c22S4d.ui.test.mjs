// c22 s4 chunk d: value#13, docs#3, home#21.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VIBE_FEATURES_LABEL } from '../../src/lib/implementWizard.js';

const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src');
const read = (f) => fs.readFileSync(path.join(src, f), 'utf8');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));

test('value#13 the Build header button says "Add or change features", with no "Vibe/Add/Remove" jargon left in src', () => {
  assert.equal(VIBE_FEATURES_LABEL, 'Add or change features');
  const left = walk(src).filter((f) => /\.(jsx?|mjs)$/.test(f) && read(path.relative(src, f)).includes('Vibe/Add/Remove'));
  assert.deepEqual(left, []);
});

test('docs#3 the use case chip row wraps and each chip truncates with a title instead of clipping mid-word', () => {
  const card = read('components/UseCaseCard.jsx');
  const row = card.split('data-kind-chip')[0].split('\n').slice(-6).join('\n');
  assert.match(row, /flex-wrap/);
  const kindChip = card.split('data-kind-chip')[1].split('>')[0] + card.split('data-kind-chip')[1].split('>')[1];
  assert.match(kindChip, /max-w-full/); assert.match(kindChip, /truncate/);
  const techChip = card.split('data-technique-chip')[1].split('>')[0] + card.split('data-technique-chip')[1].split('>')[1];
  assert.match(techChip, /max-w-full/); assert.match(techChip, /truncate/); assert.match(techChip, /title=/);
});

test('home#21 the empty Review tab says "No review yet" with one Start New Discovery button wired to the Start tab', () => {
  const page = read('pages/ResultsPage.jsx');
  assert.match(page, /No review yet/);
  assert.match(page, /onStart/);
  assert.match(page, /Start New Discovery/);
  assert.match(read('App.jsx'), /onStart=\{[^}]*nav\('choose'\)/);
  assert.doesNotMatch(page, /sessionsLoaded && sessions\.length === 0/);
});
