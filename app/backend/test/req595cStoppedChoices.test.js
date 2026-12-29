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

test('REQ-595c: the ordinary failed-build card offers one set of choices and no Report choice, the Report issue button is the one Report action', async () => {
  const w = await import(libUrl);
  const latest = { spec_json: { config: { profiles: { preview: { entity_cap: 100 } } } } };
  const ids = w.failureCardChoices(latest, { notebookUrl: 'https://x/nb' }).map((c) => c.id);
  assert.deepEqual(ids, ['smaller', 'technique', 'notebook', 'ask']);
  assert.equal(ids.includes('report'), false);
  assert.equal(new Set(ids).size, ids.length);
  const page = require('node:fs').readFileSync(path.resolve(__dirname, '..', '..', 'frontend', 'src', 'pages', 'ImplementPage.jsx'), 'utf8');
  assert.match(page, /: failureCardChoices\(latest,/);
  assert.doesNotMatch(page, /: failureChoices\(latest,/);
  const diag = require('node:fs').readFileSync(path.resolve(__dirname, '..', '..', 'frontend', 'src', 'components', 'useBuildDiagnostics.jsx'), 'utf8');
  assert.equal((diag.match(/Report issue/g) || []).length >= 1, true);
});
