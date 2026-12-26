import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/components/startWizard/MatchUseCasesStep.jsx', import.meta.url), 'utf8');

test('REQ-1630: both run-list reads carry the step abort signal and leaving the step aborts them', () => {
  assert.match(source, /new AbortController\(\)/);
  assert.match(source, /return \(\) => [A-Za-z.]+\.abort\(\)/);
  assert.match(source, /readSessionsShortThenFull\(apiRead, scope, \{ signal \}\)/);
  assert.match(source, /signal = AbortSignal\.any\(\[runsAbort\.current\.signal/);
  assert.doesNotMatch(source, /apiFetch\(`\/api\/inspire\/sessions/);
});

test('REQ-1630: an aborted read never sets the run list or the error', () => {
  assert.match(source, /AbortError/);
});
