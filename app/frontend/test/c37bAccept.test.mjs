// C36-W2-02: after Accept the Review shows the accepted run and no Accept button.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { acceptView } from '../src/lib/startWizard.js';

const src = readFileSync(new URL('../src/components/match/MatchResultsPanel.jsx', import.meta.url), 'utf8');

test('C36-W2-02: after Accept the Review shows the accepted run and no Accept button', () => {
  const view = acceptView({ state: 'done', accepted: [{ verdict: 'match' }, { verdict: 'partial' }, { verdict: 'none' }] }, { run_id: '612373375743302', state: 'done' });
  assert.equal(view.showAccept, false, 'no MATCH_ACCEPT button once accepted');
  assert.match(view.text, /Accepted/);
  assert.match(view.text, /612373375743302/);
  assert.match(view.text, /3/);
  assert.equal(acceptView({ state: 'done', accepted: [] }, null).showAccept, true, 'before Accept the button stays');
  assert.equal(acceptView({ state: 'done', accepted: [] }, { run_id: '9', state: 'running' }).showAccept, false, 'a started accept run hides it too');
});

test('C36-W2-02: the panel re-reads the match inside accept and uses acceptView', () => {
  const body = src.slice(src.indexOf('const accept = async'));
  assert.match(body.slice(0, body.indexOf('return (')), /readMatch\(/);
  assert.match(src, /acceptView\(/);
});

test('C37b: after a reload (array accepted, no local run) the text has no undefined run id', () => {
  const accepted = [{ verdict: 'match' }, { verdict: 'none' }, { verdict: 'partial' }];
  const view = acceptView({ state: 'done', accepted }, null);
  assert.equal(view.showAccept, false);
  assert.doesNotMatch(view.text, /undefined/);
  assert.equal(view.text, 'Accepted. 2 use cases created.');
});
