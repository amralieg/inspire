// REQ-525 (Amr: the documents run "must support run in background like you did" for the value run): the run lives above the pages so hiding the
// dialog or leaving Results never stops it, the dialog starts it through that run, and a bar shows it while the dialog is hidden.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildSync } from 'esbuild';

const src = (p) => fs.readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');
const bundle = (p) => buildSync({ entryPoints: [new URL(`../src/${p}`, import.meta.url).pathname], bundle: true, write: false, format: 'esm', platform: 'node', loader: { '.jsx': 'jsx' }, jsx: 'automatic' }).outputFiles[0].text;

test('REQ-525: docsCounts counts done, failed, stopped and the plan total', async () => {
  const { docsCounts } = await import(`data:text/javascript;base64,${Buffer.from(bundle('lib/docsRun.jsx')).toString('base64')}`);
  const run = { plan: [{}, {}, {}, {}], files: { a: { state: 'done' }, b: { state: 'failed' }, c: { state: 'stopped' }, d: { state: 'working' } } };
  assert.deepEqual(docsCounts(run), { done: 1, failed: 1, stopped: 1, total: 4 });
  assert.deepEqual(docsCounts(null), { done: 0, failed: 0, stopped: 0, total: 0 });
});

test('REQ-525: the app wraps every page in the documents run, the dialog starts through it, and a bar shows it while the dialog is hidden', () => {
  assert.match(src('App.jsx'), /<DocsRunProvider>[\s\S]*<\/DocsRunProvider>/, 'the run lives above the pages');
  assert.match(src('components/GenerateDocsDialog.jsx'), /docsRun\.start\(/, 'the dialog starts the app-level run, not its own');
  assert.doesNotMatch(src('components/GenerateDocsDialog.jsx'), /\bgenerateDocs\(/, 'the dialog does not run the files itself');
  const panel = src('components/GenerateDocsPanel.jsx');
  assert.match(panel, /<BackgroundRunBar[\s\S]*data-docs-bg/, 'the bar for a hidden run');
  assert.match(panel, /show\b[\s\S]*dismiss|onOpen=\{show\}/, 'Open and Dismiss on the bar');
  assert.match(src('lib/docsRun.jsx'), /hide = useCallback\(\(\) => setRun/, 'hiding only closes the panel, the run keeps going');
});
