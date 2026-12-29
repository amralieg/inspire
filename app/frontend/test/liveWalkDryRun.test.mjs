// C76 walk scripts (REQ-1085): runs the dry-run tests of app/scripts/live_walk/test (fixture pages, no App) in the frontend unit suite, each file in its own process so module-level guards never leak between files.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { spawnSync } from 'node:child_process';
const dir = new URL('../../scripts/live_walk/test/', import.meta.url);
for (const f of readdirSync(dir).filter((n) => n.endsWith('.test.mjs'))) {
  test(`live_walk/test/${f}`, () => {
    const r = spawnSync(process.execPath, ['--test', fileURLToPath(new URL(f, dir))], { encoding: 'utf8', env: { ...process.env, NODE_OPTIONS: '' }, maxBuffer: 1 << 26 });
    assert.equal(r.status, 0, `${r.stdout.slice(-3000)}\n${r.stderr.slice(-1000)}`);
  });
}
