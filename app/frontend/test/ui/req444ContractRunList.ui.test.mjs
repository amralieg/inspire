import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL(`../../src/${file}`, import.meta.url), 'utf8');

test('REQ-444-contract: the Match use cases run list asks for every run, as Start and Review do', () => {
  const source = read('components/startWizard/MatchUseCasesStep.jsx');
  const at = source.indexOf('/api/inspire/sessions');
  assert.match(source.slice(Math.max(0, at - 250), at), /all: '1'/);
});

test('REQ-444-contract control: Review still lists every run', () => {
  assert.match(read('pages/ResultsPage.jsx'), /all: '1'/);
});
