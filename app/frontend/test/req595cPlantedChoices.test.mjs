import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMutated } from './ui/mutatedModule.mjs';

function check(m) {
  const choices = m.stoppedChoices({ notebookUrl: '' });
  assert.deepEqual(choices.map((c) => c.id), ['notebook'], 'one stopped choice; Report issue lives in the diagnostics dialog');
}

test('REQ-595c must-keep: the failed-build card offers one choice', async () => {
  check(await loadMutated('implementWizard.js'));
});

test('REQ-595c must-fail: a copy that adds a second Report choice is caught', async () => {
  const m = await loadMutated('implementWizard.js', "        : 'go/inspire writes the Databricks AI notebook for this use case, and you run it yourself.' },\n", "        : 'go/inspire writes the Databricks AI notebook for this use case, and you run it yourself.' },\n    { id: 'report', label: 'Report issue', url: '', detail: '' },\n");
  assert.throws(() => check(m), assert.AssertionError);
});
