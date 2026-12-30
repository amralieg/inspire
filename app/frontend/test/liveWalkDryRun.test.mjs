import test from 'node:test'; import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { fileURLToPath } from 'node:url'; import { spawn } from 'node:child_process';
const dir = new URL('../../scripts/live_walk/test/', import.meta.url);
const { NODE_TEST_CONTEXT, ...ENV } = process.env;
const dryRun = (file) => new Promise((resolve) => {
  const p = spawn(process.execPath, ['--test', file], { env: { ...ENV, NODE_OPTIONS: '' } });
  let out = '';
  p.stdout.on('data', (d) => { out = (out + d).slice(-4000); });
  p.stderr.on('data', (d) => { out = (out + d).slice(-4000); });
  p.on('close', (status) => resolve({ status, out }));
});
test('a failing walk dry-run file fails its run', async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'walkdry_'));
  try {
    const f = join(tmp, 'fails.test.mjs');
    writeFileSync(f, "import test from 'node:test'; import assert from 'node:assert/strict'; test('x', () => assert.equal(1, 2));\n");
    assert.notEqual((await dryRun(f)).status, 0);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});
test('live_walk dry-run files', { concurrency: 6 }, async (t) => {
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.test.mjs'))) {
    t.test(`live_walk/test/${f}`, async () => {
      const r = await dryRun(fileURLToPath(new URL(f, dir)));
      assert.equal(r.status, 0, r.out);
    });
  }
});
