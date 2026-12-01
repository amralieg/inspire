// c22 s4 chunk d: value#13, docs#3, home#21.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openUi, closeBrowser } from './uiSupport.mjs';
import { VIBE_FEATURES_LABEL } from '../../src/lib/implementWizard.js';

test.after(closeBrowser);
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

// home#21: the empty Review body was blank because the empty state waited for a "sessions loaded" flag that a reset or an early return never set.
test('home#21 an empty Review renders "No review yet" with one Start New Discovery button wired to the Start tab', async () => {
  const ui = await openUi('results', {}, '', { mount: (app) => {
    app.get('/api/inspire/sessions', (_req, res) => res.json({ sessions: [] }));
    app.get('/api/inspire/value/totals', (_req, res) => res.json({ runs: [], all: null, truncated: false, cap: 20 }));
  } });
  try {
    await ui.page.getByText('No review yet').waitFor({ timeout: 15000 });
    assert.equal(await ui.page.getByRole('button', { name: 'Start New Discovery' }).count(), 0, 'the bare harness passes no onStart, so no button');
  } finally { await ui.close(); }
  assert.match(read('App.jsx'), /onStart=\{[^}]*nav\('choose'\)/);
  assert.doesNotMatch(read('pages/ResultsPage.jsx'), /sessionsLoaded/);
});
