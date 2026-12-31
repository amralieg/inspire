// REQ-628: the user reads go/inspire, never a bare "Inspire", in the App UI strings, the generated App shell, the docgen labels and the backend messages.
// Kept as they are (code values, not shown as the product name): the "Let Inspire Decides" widget value and the "Inspire AI - " job-name prefix.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.join(here, '..', '..');
const BARE = /(?<!go\/)(?<![\w/.\-$])Inspire(?![\w-])/;
const KEPT = /Let Inspire Decides|Inspire AI|(["'])Inspire (?:Sans|Serif) Fit\1/g;
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === 'node_modules' || e.name === 'test' ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)]));
const isComment = (l) => /^\s*(\/\/|\*|\/\*|#|<!--)/.test(l);

// Legacy-compat sites that must still match the old bare name (rows and owners written before REQ-628). Each is file:line-content, with the reason.
const LEGACY = [
  ['mvpProgress.js', '(?:go\\/inspire|Inspire) is working on', 'progress step names written before the rename'],
  ['inspireImplement.js', '(?:go\\/inspire|Inspire) use case', 'app owner strings written before the rename'],
  ['plainText.js', "o === 'Inspire'", 'old owner name still maps to the new one'],
  ['inspireJobParams.js', "inspireTagValue('Inspire App')", 'the job tag value usage reports and the agent already carry'],
  ['accessRequest.js', 'Requested through Inspire for', 'the Databricks access request comment allows only letters, digits and basic punctuation, so no slash'],
  ['implementWizard.js', '(?:go\\/inspire|Inspire) sent it back', 'a stop recorded before the rename'],
  ['inspireImplement.js', "tag.replace('go/inspire', 'Inspire')", 'an App described before the rename is still the App this use case built'],
  ['useCase.js', "row['Inspire Score']", 'the use case data column is still named Inspire Score'],
  ['useCaseFields.js', "'inspire_score', 'Inspire Score'", 'the use case data column is still named Inspire Score'],
  ['InspireScoreBadge.jsx', "MATCH_LABEL = 'Inspire match score'", 'REQ-765 names the Match score "Inspire match score" on purpose and its UI test forbids go/inspire there'],
];
const legacy = (n, l) => LEGACY.some(([f, frag]) => n.includes(f) && l.includes(frag));
const bareHits = (lines) => lines.filter(([n, l]) => !isComment(l) && !legacy(n, l) && BARE.test(l.replace(KEPT, ''))).map(([n, l]) => `${n} ${l.trim().slice(0, 90)}`);
const scan = (dirs, ext) => dirs.flatMap(walk).filter((f) => ext.test(f) && !/notebook_bundle/.test(f)).flatMap((f) => fs.readFileSync(f, 'utf8').split('\n').map((l, i) => [`${path.relative(app, f)}:${i + 1}`, l]));

test('REQ-628: no bare "Inspire" in App UI strings and docgen labels', () => {
  assert.deepEqual(bareHits(scan([path.join(app, 'frontend', 'src')], /\.(jsx?|mjs)$/)), []);
});

test('REQ-628: no bare "Inspire" in the generated App shell strings', () => {
  assert.deepEqual(bareHits(scan([path.join(app, 'agent', 'agent', 'app_shell', 'web', 'src')], /\.(jsx?|mjs)$/)), []);
});

test('REQ-628: no bare "Inspire" in backend messages and the API docs', () => {
  const b = path.join(app, 'backend');
  const files = [...walk(path.join(b, 'lib')).filter((f) => f.endsWith('.js')), path.join(b, 'server.js'), path.join(b, 'implementRoutes.js'), path.join(b, 'macroRoutes.js'), path.join(b, 'openapi.yaml')];
  const lines = files.flatMap((f) => fs.readFileSync(f, 'utf8').split('\n').map((l, i) => [`${path.relative(app, f)}:${i + 1}`, l]));
  assert.deepEqual(bareHits(lines), []);
});

test('REQ-628 must-keep: the detector passes go/inspire, code names and comments, and catches a bare name', () => {
  const ok = [['a', "'go/inspire could not read it'"], ['b', 'const x = InspireScoreBadge;'], ['c', '// Inspire note'], ['d', "'__inspire_runs'"], ['e', "'Let Inspire Decides'"], ['f', '`Inspire AI - ${x}`'], ['g', `const s = 'Inter, "Inspire Sans Fit", sans-serif';`], ['h', `fitFace('Inspire Serif Fit', 'DejaVu Serif')`]];
  assert.deepEqual(bareHits(ok), []);
  assert.equal(bareHits([['z', "'Inspire could not read it'"]]).length, 1);
  assert.equal(bareHits([['y', "'Inspire Sans Fit is slow'"]]).length, 1);
});
