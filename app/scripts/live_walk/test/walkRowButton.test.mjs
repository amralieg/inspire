// REQ-594c REQ-594e REQ-780 REQ-782: a walk opens the value dialog from a use case ROW, never from the banner link of the same name ("Calculate value" for the not yet calculated rows), which opens no dialog.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const dir = new URL('..', import.meta.url);
test('no walk clicks the first page-wide Calculate value / Edit value button', () => {
  const bad = readdirSync(dir).filter((f) => f.endsWith('.mjs')).filter((f) => /page\.getByRole\('button', \{ name: \/\^\(Calculate value\|Edit value\)\/ \}\)\.first\(\)\.click/.test(readFileSync(new URL(f, dir), 'utf8')));
  assert.deepEqual(bad, []);
});
test('REQ-594c: walk594c opens the wizard through Recalculate when the row is already valued (Edit value choice dialog has no Next)', () => {
  const src = readFileSync(new URL('walk594c.mjs', dir), 'utf8');
  assert.match(src, /name: \/\^Recalculate\$\//);
  assert.ok(src.indexOf('Recalculate$') < src.indexOf('Include '), 'Recalculate is clicked before the Kinds page is read');
});
