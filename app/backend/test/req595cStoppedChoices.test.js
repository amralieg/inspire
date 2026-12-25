const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const libUrl = pathToFileURL(path.resolve(__dirname, '..', '..', 'frontend', 'src', 'lib', 'implementWizard.js')).href;

test('REQ-595c: a failed build card offers exactly one choice, the notebook; Report issue is not a card choice', async () => {
  const w = await import(libUrl);
  const choices = w.stoppedChoices({ notebookUrl: '' });
  assert.deepEqual(choices.map((c) => c.id), ['notebook']);
  assert.equal(choices.some((c) => c.id === 'report' || c.id === 'scope'), false);
  assert.equal(w.stoppedChoices({ notebookUrl: 'https://x/nb' })[0].url, 'https://x/nb');
  assert.equal(w.stoppedChoices({ notebookUrl: 'https://x/nb' }).length, 1);
});
