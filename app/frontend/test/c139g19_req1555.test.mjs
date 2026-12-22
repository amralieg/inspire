// REQ-1555: stage durations count busy time, not first-to-last write. Runs the real stageDurationsOf (bundled from StageDurationsDialog.jsx);
// must-fail runs the same function from a copy with the idle-gap rule planted away (first-to-last), through the same judge.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build } from 'esbuild';

const ENTRY = new URL('../src/components/monitor/StageDurationsDialog.jsx', import.meta.url).pathname;
// The dialog only needs useMemo and the JSX runtime to be importable; the function under test is plain.
const STUB = { name: 'stub-react', setup(b) {
  b.onResolve({ filter: /^react(\/jsx-runtime)?$|ModalDialog$/ }, (a) => ({ path: a.path, namespace: 'stub' }));
  b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export const useMemo = (f) => f(); export const jsx = () => null; export const jsxs = () => null; export const Fragment = null; export const useEffect = () => {}; export const useRef = () => ({}); export const useState = (v) => [v, () => {}]; export default {};', loader: 'js' }));
} };
async function load(from, to) {
  const out = await build({
    entryPoints: [ENTRY], bundle: true, write: false, format: 'esm', jsx: 'automatic', platform: 'node', logLevel: 'silent',
    loader: { '.jsx': 'jsx' },
    plugins: [STUB, ...(from ? [{ name: 'mutate', setup(b) { b.onLoad({ filter: /StageDurationsDialog\.jsx$/ }, (a) => {
      const src = fs.readFileSync(a.path, 'utf8'); assert.ok(src.includes(from), `target present: ${from}`);
      return { contents: src.replace(from, to), loader: 'jsx' };
    }); } }] : [])],
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'req1555-'));
  const file = path.join(dir, 'm.mjs');
  fs.writeFileSync(file, out.outputFiles[0].text);
  try { return await import(`file://${file}`); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
const T0 = Date.parse('2026-12-20T10:00:00Z');
const at = (min) => new Date(T0 + min * 60000).toISOString();
// Review: two saves 30 s apart, 45 minutes of waiting, two more saves 20 s apart. Busy time is 50 s, first-to-last is 46 min.
const STEPS = [
  { stage_name: 'review', last_updated: at(0) }, { stage_name: 'review', last_updated: new Date(T0 + 30000).toISOString() },
  { stage_name: 'review', last_updated: at(46) }, { stage_name: 'review', last_updated: new Date(T0 + 46 * 60000 + 20000).toISOString() },
];
const busy = (mod) => mod.stageDurationsOf(STEPS).reduce((n, r) => n + r.ms, 0);

test('REQ-1555 must-keep: a stage with a 45 minute gap counts only the busy seconds', async () => {
  const mod = await load();
  assert.equal(busy(mod), 50000);
  assert.equal(mod.stageDurationsOf(STEPS).length, 1);
});

test('REQ-1555 must-fail: the same function with the idle-gap rule removed (first-to-last) is caught', async () => {
  const mod = await load('<= IDLE_GAP_MS', '<= Infinity');
  assert.notEqual(busy(mod), 50000);
  assert.ok(busy(mod) > 40 * 60000, `first-to-last counts the wait: ${busy(mod)}`);
});
