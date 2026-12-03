// REQ-535: no stylesheet lets the full-page Ask Genie column, its suggestions or its input grow wider than 780px.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

test('every [data-genie-full] .g-sugg / .g-in / .g-col width cap is at most 780px', () => {
  const dir = new URL('../src/styles/', import.meta.url).pathname;
  const caps = [];
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.css'))) {
    for (const [, sel, body] of readFileSync(join(dir, f), 'utf8').matchAll(/([^{}]*\[data-genie-full\][^{}]*\.(?:g-sugg|g-in|g-col)[^{}]*)\{([^}]*)\}/g)) {
      const m = body.match(/max-width:\s*(\d+)px/);
      if (m) caps.push([f, sel.trim(), Number(m[1])]);
    }
  }
  assert.ok(caps.length >= 2, 'the column caps exist');
  assert.deepEqual(caps.filter(([, , px]) => px > 780), []);
});
