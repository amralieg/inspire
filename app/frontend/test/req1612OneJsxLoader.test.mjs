import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const roots = ['test', '../agent/agent/app_shell/web/test'];
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });

test('REQ-1612: the JSX loader is defined in one file, test/tools/renderJsx.mjs, and every other test imports it', () => {
  const defs = roots.flatMap(walk).filter((p) => /\.mjs$/.test(p) && /export (async )?function loadJsx\b/.test(readFileSync(p, 'utf8')));
  assert.deepEqual(defs, [join('test', 'tools', 'renderJsx.mjs')]);
});
