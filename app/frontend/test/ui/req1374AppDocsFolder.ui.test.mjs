import test from 'node:test';
import assert from 'node:assert/strict';
import { appDocsFolder, sessionOwnFiles } from '../../src/lib/artifactFiles.js';

test('REQ-1374: the App own docs folder of a run is the mvp folder beside the notebook', () => {
  assert.equal(appDocsFolder('/Workspace/Shared/inspire-app/inspire_discover', '42'), '/Workspace/Shared/inspire-app/mvp/docs_42');
  assert.equal(appDocsFolder('', '42'), '');
  assert.equal(appDocsFolder('inspire_discover', '42'), '');
  assert.equal(appDocsFolder('/Workspace/Shared/a/nb', ''), '');
});

test('REQ-1374: files in the App docs folder of another run are not listed (must-exclude)', () => {
  const f = (path) => ({ path, name: path.split('/').pop(), is_directory: false });
  const own = [f('/Workspace/Shared/a/mvp/docs_42/x.pdf'), f('/Workspace/Shared/a/mvp/docs_7/y.pdf')];
  assert.deepEqual(sessionOwnFiles(own, '42').map((x) => x.name), ['x.pdf']);
});
