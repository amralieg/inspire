// REQ-1577: generating documents reads the saved value plans it is given and never plans a value: no file of the docs path names the case-plan route or the bulk value worker.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.resolve(import.meta.dirname, '../src');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === 'fonts' ? [] : walk(path.join(d, e.name))) : /\.(js|jsx)$/.test(e.name) ? [path.join(d, e.name)] : []));
const DOCS_PATH = [...walk(path.join(SRC, 'lib/docgen')), ...['lib/docsRun.jsx', 'lib/generateDocs.js', 'components/GenerateDocsDialog.jsx', 'components/GenerateDocsPanel.jsx'].map((f) => path.join(SRC, f))];

test('the docs path is not empty and none of its files plans a value (no case-plan route, no value worker)', () => {
  assert.ok(DOCS_PATH.length > 25);
  const planning = DOCS_PATH.filter((f) => /case-plan|CASE_PLAN_ROUTE|valueWorker|valueBulk|runWorker/.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(SRC, f));
  assert.deepEqual(planning, []);
});
