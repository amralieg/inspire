// c25_w3docs (RC11J-W3-02, T-STR-01, REQ-621): the Documents listing shows only the asked run's files. The App saves a run's documents
// into `docs_<session id>` under the run folder, so a folder holding 2 sessions' files lists only the asked session's.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sessionOwnFiles, sessionDocsFolder } from '../../src/lib/artifactFiles.js';

const f = (path) => ({ path, name: path.split('/').pop(), is_directory: false });
const root = '/Workspace/out/biz';

test('a folder with 2 sessions files lists only the asked session (must-fail before)', () => {
  const files = [f(`${root}/docs_111/Walk_A_strategy.pdf`), f(`${root}/docs_222/Walk_B_strategy.pdf`), f(`${root}/docs_222/UC1_catalog.pdf`)];
  assert.deepEqual(sessionOwnFiles(files, '222').map((x) => x.name), ['Walk_B_strategy.pdf', 'UC1_catalog.pdf']);
  assert.deepEqual(sessionOwnFiles(files, '111').map((x) => x.name), ['Walk_A_strategy.pdf']);
});

test('files outside any docs_<id> folder (the agent outputs) stay listed (must-keep)', () => {
  const files = [f(`${root}/results.xlsx`), f(`${root}/docs_111/a.pdf`)];
  assert.deepEqual(sessionOwnFiles(files, '222').map((x) => x.name), ['results.xlsx']);
});

test('the save folder of a run is docs_<session id> under its generation path', () => {
  assert.equal(sessionDocsFolder(`${root}/`, '222'), `${root}/docs_222`);
});

// C70-DOCS-WSLIST-404: a run with no documents has no docs_<id> folder; asking to list it answered 404 on every Overview open.
test('the docs folder is asked for only when the run folder lists it, by the listed path', async () => {
  const { sessionDocsFolderListed } = await import('../../src/lib/artifactFiles.js');
  const d = (path) => ({ path, name: path.split('/').pop(), is_directory: true });
  assert.equal(sessionDocsFolderListed([f(`${root}/results.xlsx`), d(`${root}/docs_111`)], '222'), '');
  assert.equal(sessionDocsFolderListed([d(`${root}/docs_111`), d(`${root}/docs_222`)], '222'), `${root}/docs_222`);
  assert.equal(sessionDocsFolderListed([f(`${root}/docs_222`)], '222'), '', 'a file of that name is no folder');
  assert.equal(sessionDocsFolderListed(null, '222'), '');
});

// C70-FIXWALKFIX: the demo reads its bundle, which holds the docs_<id> list, so the demo asks for that folder whatever the run folder lists.
test('the demo asks for the run docs folder from its bundle; a live run only when the run folder lists it', async () => {
  const { docsFolderToList } = await import('../../src/lib/artifactFiles.js');
  const rootFiles = [f(`${root}/results.xlsx`)];
  assert.equal(docsFolderToList({ generationPath: root, rootFiles, sessionId: '222', showcase: 'demo' }), `${root}/docs_222`);
  assert.equal(docsFolderToList({ generationPath: root, rootFiles, sessionId: '222', showcase: '' }), '');
});
