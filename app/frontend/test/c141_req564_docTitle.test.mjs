import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const walk = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));

test('REQ-564: no document design prints the strategic AI or Databricks Inspire AI wording', () => {
  const root = new URL('../src/lib/docgen', import.meta.url).pathname;
  for (const f of walk(root).filter((p) => p.endsWith('.js'))) {
    const src = readFileSync(f, 'utf8');
    assert.doesNotMatch(src, /Strategic AI Use Cases/i, f);
    assert.doesNotMatch(src, /DATABRICKS INSPIRE AI/, f);
  }
  assert.match(readFileSync(join(root, 'designs/scoreInfographic.js'), 'utf8'), /const TITLE = 'Use Cases from go\/inspire'/);
});
