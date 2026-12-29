import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SRC = new URL('../src/', import.meta.url).pathname;
const BANNER = /Refine its score|refine[ -]?banner/i;
const TEMP = /^[._]/;
const gone = (fn, fallback) => { try { return fn(); } catch (e) { if (e.code === 'ENOENT') return fallback; throw e; } };
const walk = (dir) => gone(() => fs.readdirSync(dir, { withFileTypes: true }), []).filter((e) => !TEMP.test(e.name)).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const hits = (dir) => walk(dir).filter((f) => /\.(jsx?|mjs)$/.test(f) && BANNER.test(gone(() => fs.readFileSync(f, 'utf8'), '')));

test('REQ-452-status: no refine banner exists in the frontend, so closing the value dialog cannot flood it (REQ-523 removed it) (must-keep)', () => {
  assert.deepEqual(hits(SRC), []);
});

test('REQ-452-status: a copy of the real card source with the banner added is caught (must-fail planted)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r452-'));
  fs.copyFileSync(path.join(SRC, 'components/UseCaseCard.jsx'), path.join(dir, 'UseCaseCard.jsx'));
  assert.deepEqual(hits(dir), []);
  fs.appendFileSync(path.join(dir, 'UseCaseCard.jsx'), "\nconst b = 'Refine its score to 9 so the order follows the value?';\n");
  assert.equal(hits(dir).length, 1);
});

test('REQ-452-status: temporary mutated copies other tests create and delete beside the sources never fail the scan (must-fail churn)', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r452c-'));
  fs.writeFileSync(path.join(dir, 'Real.jsx'), 'export default 1;\n');
  let stop = false;
  const churn = (async () => {
    for (let i = 0; !stop; i++) {
      const f = path.join(dir, i % 2 ? `.mutated${i}.mjs` : `_tmp${i}.js`);
      fs.writeFileSync(f, "const b = 'Refine its score';\n");
      await new Promise((r) => setImmediate(r));
      fs.rmSync(f, { force: true });
    }
  })();
  try {
    for (let i = 0; i < 3000; i++) assert.deepEqual(hits(dir), []);
  } finally { stop = true; await churn; }
});
