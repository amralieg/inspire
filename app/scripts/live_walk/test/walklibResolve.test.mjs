// REQ-0048: walklib resolves playwright from app/frontend (the only place CI installs it), not only from app/scripts.
import test from 'node:test'; import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('walklib imports where playwright lives only under app/frontend/node_modules', async () => {
  const root = mkdtempSync(join(tmpdir(), 'walklib-'));
  const lw = join(root, 'app', 'scripts', 'live_walk'); const pw = join(root, 'app', 'frontend', 'node_modules', 'playwright');
  mkdirSync(lw, { recursive: true }); mkdirSync(pw, { recursive: true });
  for (const f of ['walklib.mjs', 'walkToken.mjs']) copyFileSync(new URL(`../${f}`, import.meta.url), join(lw, f));
  writeFileSync(join(root, 'app', 'frontend', 'package.json'), '{"name":"f","private":true}');
  writeFileSync(join(pw, 'package.json'), '{"name":"playwright","main":"index.js"}');
  writeFileSync(join(pw, 'index.js'), 'exports.chromium = { launch: async () => "stub" };');
  const lib = await import(join(lw, 'walklib.mjs'));
  assert.equal(typeof lib.VIEWPORTS, 'object');
});
