// REQ-628 (c43_icons): visible text says go/inspire; identifiers, headers, and server-message matchers keep the old word.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const src = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
// Kept: comments, log tags, the HTTP header, the data key read from old runs, regexes over backend text, the Avg score stat gi6Brand pins.
const KEPT = /^\s*(\/\/|\/\*|\*|\{\/\*)|console\.|\[Inspire\]|X-Inspire|scoreOf\(|\.exec\(|Avg Inspire score|=\s*\/[^/]*Inspire/;

test('REQ-628: no visible bare "Inspire" left in the App source', () => {
  const hits = walk(src).filter((f) => /\.jsx?$/.test(f) && !f.includes(`${path.sep}docgen${path.sep}`))
    .flatMap((f) => fs.readFileSync(f, 'utf8').split('\n').map((l, i) => [f, i + 1, l]))
    .filter(([, , l]) => /\bInspire\b/.test(l) && !KEPT.test(l)).map(([f, n]) => `${path.relative(src, f)}:${n}`);
  assert.deepEqual(hits, []);
});
