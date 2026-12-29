import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { build } from 'esbuild';

const tmp = mkdtempSync(join(tmpdir(), 'req578ops-'));
const root = process.cwd();
async function load() {
  const entry = `import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import DataStep from ${JSON.stringify(join(root, 'src/components/startWizard/DataStep.jsx'))};
import FindDataStep from ${JSON.stringify(join(root, 'src/components/startWizard/FindDataStep.jsx'))};
import { RunBoxes } from ${JSON.stringify(join(root, 'src/components/RunMetrics.jsx'))};
export * from ${JSON.stringify(join(root, 'src/lib/startWizard.js'))};
export const draw = (C, props) => renderToStaticMarkup(createElement(C, props));
export { DataStep, FindDataStep, RunBoxes };`;
  const res = await build({ stdin: { contents: entry, loader: 'jsx', resolveDir: root }, bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic', loader: { '.js': 'jsx', '.css': 'empty' }, logLevel: 'silent' });
  const file = join(tmp, 'm.cjs');
  writeFileSync(file, res.outputFiles[0].text);
  return createRequire(import.meta.url)(file);
}
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const jobParams = createRequire(import.meta.url)(join(root, '..', 'backend', 'lib', 'inspireJobParams.js'));
const withOp = (op, extra = {}) => ({ '00_business_name': 'Acme', '15_operation': op, ...extra });

test('REQ-578 the launch offers Discover and Match only, and a Generate Use Cases launch is refused', async () => {
  const w = await load();
  assert.deepEqual([w.OPERATION_DISCOVER, w.OPERATION_MATCH], ['Discover Use Cases', 'Match Use Cases']);
  assert.throws(() => jobParams.sanitizeInspireNotebookJobParams(withOp('Generate Use Cases')), /no longer a launch operation/);
  assert.doesNotThrow(() => jobParams.sanitizeInspireNotebookJobParams(withOp('Discover Use Cases')));
});

test('REQ-578 the agent Match operation runs in two phases, match then accept, and accept stays in the same session as a normal run', async () => {
  const w = await load();
  assert.deepEqual(w.MATCH_PHASES, ['match', 'accept']);
  assert.equal(jobParams.sanitizeInspireNotebookJobParams(withOp('Match Use Cases'))['19_match_phase'], 'match');
  assert.equal(jobParams.sanitizeInspireNotebookJobParams(withOp('Match Use Cases', { '19_match_phase': 'accept' }))['19_match_phase'], 'accept');
  assert.throws(() => jobParams.sanitizeInspireNotebookJobParams(withOp('Match Use Cases', { '19_match_phase': 'bogus' })), /19_match_phase must be one of/);
  assert.throws(() => jobParams.sanitizeInspireNotebookJobParams(withOp('Discover Use Cases', { '19_match_phase': 'accept' })), /Match Use Cases only/);
});

test('REQ-578 the Data step on both paths advises production catalogs only', async () => {
  const w = await load();
  assert.match(w.PRODUCTION_CATALOG_ADVICE, /production catalogs only/i);
  const find = text(w.draw(w.FindDataStep, { draft: { catalogs: [] }, setDraft() {}, settings: {}, apiFetch: () => new Promise(() => {}), onReady() {}, onEditStep() {}, catalogCache: {} }));
  assert.ok(find.includes(w.PRODUCTION_CATALOG_ADVICE));
  const src = readFileSync(join(root, 'src/components/startWizard/DataStep.jsx'), 'utf8');
  assert.match(src, /data-production-advice[^>]*>\{PRODUCTION_CATALOG_ADVICE\}/);
});

test('REQ-578 the runs list shows the value and the average score of a run', async () => {
  const w = await load();
  const h = text(w.draw(w.RunBoxes, { status: 'completed', score: 7.3, value: { totals: [{ currency: 'USD', amount: 2500000 }], n_calculated: 2, n_estimated: 0, currency: 'USD' }, valueKnown: true, uses: 10, mvps: 1, docs: 0 }));
  assert.match(h, /7\.3/);
  assert.match(h, /average go\/inspire score/);
  assert.match(h, /2\.5M|2,500,000/);
});

test('REQ-578 an accepted match launches the accept phase of the same session through the normal run path', () => {
  const src = readFileSync(join(root, '..', 'backend', 'lib', 'matchRoutes.js'), 'utf8');
  assert.match(src, /launchParams\(body\.params, at\.db, session\.id, 'accept'/);
  assert.match(src, /launchRun\(req, \{ params,/);
});
