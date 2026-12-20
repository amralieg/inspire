// REQ-806 REQ-C65-001: a light use case row (rows past the first 20 of a long list) opens its reader on click, Enter or Space like a full row.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'r806-')), 'b.cjs');
await build({
  stdin: { contents: "export { LightRows } from './src/components/results/UseCaseRow.jsx';", resolveDir: root, loader: 'jsx' },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const { LightRows } = createRequire(import.meta.url)(outfile);

const ROWS = [{ uc: { 'Use Case Name': 'Churn watch' }, index: 20, rowAttrs: { 'data-row-key': 'k21' } }];
const lightRow = (onOpen) => LightRows.type({ rows: ROWS, onOpen })[0].props;

test('REQ-806 a light row opens its reader on click, and is focusable and shows a pointer', () => {
  const opened = [];
  const p = lightRow((key) => opened.push(key));
  assert.equal(p.tabIndex, 0, 'a light row can take focus');
  assert.match(p.className, /cursor-pointer/);
  p.onClick();
  assert.deepEqual(opened, ['k21'], 'the click opens the row by its key');
});

test('REQ-806 a light row opens on Enter and Space on itself, and on no other key or inner target', () => {
  const opened = [];
  const p = lightRow((key) => opened.push(key));
  const self = {};
  const press = (key, target = self) => { let prevented = false; p.onKeyDown({ key, target, currentTarget: self, preventDefault: () => { prevented = true; } }); return prevented; };
  assert.equal(press('Enter'), true);
  assert.equal(press(' '), true);
  assert.equal(press('a'), false);
  assert.equal(press('Enter', {}), false, 'a key pressed on a control inside the row does not open it');
  assert.deepEqual(opened, ['k21', 'k21']);
});

// REQ-806 (REQ-070): the light rows of a 600 row list are memoized in chunks on a fixed grid of the row index, one chunk element per LIGHT_CHUNK rows. A chunk per ROW_STEP rows built 116 LightRows elements on every fill-in step (1.6 s of a 9 s profile on a 6x slower CPU).
test('REQ-806 light rows are chunked on a fixed grid of LIGHT_CHUNK, not one chunk per fill-in step', async () => {
  const { readFileSync } = await import('node:fs');
  const page = readFileSync(new URL('../src/pages/ResultsPage.jsx', import.meta.url), 'utf8');
  const row = readFileSync(new URL('../src/components/results/UseCaseRow.jsx', import.meta.url), 'utf8');
  const chunk = Number(/export const LIGHT_CHUNK = (\d+)/.exec(row)?.[1]);
  const step = Number(/export const ROW_STEP = (\d+)/.exec(row)?.[1]);
  assert.ok(chunk >= 10 * step, `a light chunk (${chunk}) holds at least ten fill-in steps (${step})`);
  assert.match(page, /idx % LIGHT_CHUNK === 0\) flush\(\)/);
  assert.doesNotMatch(page, /% ROW_STEP === 0\) flush/, 'no chunk boundary per fill-in step');
});
