// REQ-594c REQ-594e REQ-780 REQ-782: a walk opens the value dialog from a use case ROW, never from the banner link of the same name ("Calculate value" for the not yet calculated rows), which opens no dialog.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const dir = new URL('..', import.meta.url);
test('no walk clicks the first page-wide Calculate value / Edit value button', () => {
  const bad = readdirSync(dir).filter((f) => f.endsWith('.mjs')).filter((f) => /page\.getByRole\('button', \{ name: \/\^\(Calculate value\|Edit value\)\/ \}\)\.first\(\)\.click/.test(readFileSync(new URL(f, dir), 'utf8')));
  assert.deepEqual(bad, []);
});
