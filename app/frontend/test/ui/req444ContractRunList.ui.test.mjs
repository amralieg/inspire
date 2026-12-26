import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL(`../../src/${file}`, import.meta.url), 'utf8');

test('REQ-444-contract: the Match use cases run list asks for every run, as Start and Review do', () => {
  const source = read('components/startWizard/MatchUseCasesStep.jsx');
  assert.match(source, /import \{ readSessionsShortThenFull \} from '..\/..\/lib\/sessionsRead'/);
  assert.doesNotMatch(source, /\/api\/inspire\/sessions/);
  assert.match(read('lib/sessionsRead.js'), /all: '1'/);
});

test('REQ-444-contract control: Review still lists every run', () => {
  assert.match(read('pages/ResultsPage.jsx'), /all: '1'/);
});
