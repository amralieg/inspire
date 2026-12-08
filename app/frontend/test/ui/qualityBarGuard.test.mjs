// REQ-165: ONE guard for the quality-bar count. Every sentence that states how many use cases meet the bar comes from
// qualityBarCountText (this side) / DatabricksInspire._quality_bar_count_text (the agent), word for word the same.
// Fail-pre: any source line that builds the count itself ("N use case(s) meet(s) the/your ...", "N of M use cases meet ...") fails.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { qualityBarCountText } from '../../src/lib/qualityBarWording.js';

const APP = fileURLToPath(new URL('../../..', import.meta.url));
const NUM = String.raw`(?:\d+|\$\{[^}]*\})`;
const HAND_BUILT = new RegExp(String.raw`${NUM}\s+(?:of\s+${NUM}\s+)?(?:use cases?\s+)?(?:found\s+)?(?:that\s+)?meets?\s+(?:your|the)\b`
  + String.raw`|use cases?'?\s*\)?\s*\}?\s*\$\{[^}]*'meets'`, 'i');
// qualityBarWording.js is the helper; runOutcome.js only strips the old wording from stored messages and never writes it.
const ALLOWED = ['frontend/src/lib/qualityBarWording.js', 'frontend/src/lib/runOutcome.js'];

function sources(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === 'node_modules' ? [] : sources(path);
    return /\.(js|jsx|mjs)$/.test(name) ? [path] : [];
  });
}

test('the helper wording is the one decided: "N of M use cases meet your <mode> bar" (the agent twin pins the same strings)', () => {
  assert.equal(qualityBarCountText(6, 3, 'High'), '3 of 6 use cases meet your High bar');
  assert.equal(qualityBarCountText(6, 3), '3 of 6 use cases meet your quality bar');
  assert.equal(qualityBarCountText(1, 1, 'Good'), '1 of 1 use case meets your Good bar');
  assert.equal(qualityBarCountText(1, 0, 'Good'), '0 of 1 use case meets your Good bar');
});

test('no frontend, backend or app_shell source writes a quality-bar count sentence of its own', () => {
  const roots = ['frontend/src', 'backend/lib', 'app_shell'].map((r) => join(APP, r)).filter((r) => { try { return statSync(r).isDirectory(); } catch { return false; } });
  const hits = roots.flatMap(sources).filter((f) => !/[\\/](build|dist|web)[\\/]/.test(relative(APP, f)) && !ALLOWED.includes(relative(APP, f)))
    .flatMap((file) => readFileSync(file, 'utf8').split('\n').map((line, i) => [file, i + 1, line])
      .filter(([, , line]) => !/^\s*(\/\/|\*|\{?\/\*)/.test(line) && HAND_BUILT.test(line)).map(([f, n, line]) => `${relative(APP, f)}:${n}: ${line.trim().slice(0, 90)}`));
  assert.deepEqual(hits, [], 'a quality-bar count sentence must come from qualityBarCountText');
});

test('the scan catches hand-built phrasings (must-include)', () => {
  for (const bad of ['`${n} use cases meet the quality bar`', '`${meets} of ${total} use cases meet your Good bar`', "'4 meet your Good bar'", '`${inspire} 3 of 6 use cases meet the quality bar`']) assert.ok(HAND_BUILT.test(bad), bad);
  assert.ok(!HAND_BUILT.test('title="Filter by whether the use case meets the quality bar"'));
});
