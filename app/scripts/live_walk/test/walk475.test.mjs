// REQ-475: the live walk opens the Value dialog through the data attributes ValueBox renders, not a name regex ("+ Calculate value at stake" never matched ^Calculate value).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VALUE_OPEN } from '../walk475.mjs';
const here = (p) => new URL(p, import.meta.url);
test('REQ-475 walk opens the value dialog by the attributes ValueBox renders', () => {
  const box = readFileSync(here('../../../frontend/src/components/ValueBox.jsx'), 'utf8');
  for (const a of VALUE_OPEN.split(',').map((x) => x.trim().replace(/^\[|\]$/g, ''))) assert.ok(box.includes(a), `ValueBox renders ${a}`);
  assert.doesNotMatch(readFileSync(here('../walk475.mjs'), 'utf8'), /name: \/\^\(Calculate value\|Edit value\)/);
});
