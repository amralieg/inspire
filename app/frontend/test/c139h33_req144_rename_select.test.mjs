import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// REQ-144: opening the rename field selects the whole current name, so typing replaces it (no "NEW+OLD" stored name).
// Runs the real hook (useUseCaseRename) against a tiny hook runtime, no browser. The must-fail case is a temp copy of
// the real module with the select call removed.
const root = new URL('../', import.meta.url).pathname;
const tmp = mkdtempSync(path.join(os.tmpdir(), 'rename-select-'));

const REACT_STUB = `
let cur = null;
export const __run = (hook, args) => { cur = cur || { s: [], r: [], e: [], i: 0, pending: [] }; cur.i = 0; cur.pending = [];
  const out = hook(...args);
  cur.pending.forEach((fn) => fn()); return out; };
export const __reset = () => { cur = null; };
export const useState = (init) => { const k = cur.i++; if (!(k in cur.s)) cur.s[k] = init; return [cur.s[k], (v) => { cur.s[k] = typeof v === 'function' ? v(cur.s[k]) : v; }]; };
export const useRef = (init) => { const k = cur.i++; if (!(k in cur.r)) cur.r[k] = { current: init }; return cur.r[k]; };
export const useCallback = (fn) => fn;
export const useEffect = (fn, deps) => { const k = cur.i++; const prev = cur.e[k]; const changed = !prev || !deps || deps.some((d, j) => d !== prev[j]); cur.e[k] = deps; if (changed) cur.pending.push(fn); };
`;
writeFileSync(path.join(tmp, 'react-stub.mjs'), REACT_STUB);

async function load(srcFile, tag) {
  const outfile = path.join(tmp, `${tag}.cjs`);
  await build({
    stdin: { contents: `export * from ${JSON.stringify(srcFile)}; export { __run, __reset } from 'react';`, resolveDir: root, loader: 'js' },
    outfile, bundle: true, platform: 'node', format: 'cjs', logLevel: 'error',
    alias: { react: path.join(tmp, 'react-stub.mjs') },
  });
  return createRequire(import.meta.url)(outfile);
}

function openRename(mod) {
  mod.__reset();
  const field = { selected: 0, focused: 0, select() { this.selected += 1; }, focus() { this.focused += 1; } };
  const render = () => mod.__run(mod.useUseCaseRename, ['Predict churn', async () => {}, undefined]);
  let api = render();
  api.setField(field);
  api.start();
  render();
  return field;
}

const realSrc = path.join(root, 'src/lib/useCaseRename.js');

test('REQ-144: on open the real rename hook focuses the field and selects its whole content (must-keep)', async () => {
  const field = openRename(await load(realSrc, 'real'));
  assert.equal(field.focused, 1);
  assert.equal(field.selected, 1);
});

test('REQ-144 must-fail: a temp copy of the hook with the select call removed is caught', async () => {
  const good = readFileSync(realSrc, 'utf8');
  const broken = good.replace('field.current?.select();', '');
  assert.notEqual(broken, good);
  const copy = path.join(tmp, 'useCaseRenameBroken.js');
  writeFileSync(copy, broken);
  const field = openRename(await load(copy, 'broken'));
  assert.equal(field.focused, 1);
  assert.equal(field.selected, 0);
});
