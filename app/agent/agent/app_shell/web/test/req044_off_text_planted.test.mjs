import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const genie = readFileSync(join(here, '..', 'src', 'Genie.jsx'), 'utf8');
const body = genie.match(/export function plainOffNote[\s\S]*?\n}\n/)[0].replace('export ', '');
const real = new Function(`${body}; return plainOffNote;`)();
const planted = (note) => String(note ?? '');

const LEAK = 'Genie off: space 01ef2a3b-4c5d-6e7f-8a9b-0c1d2e3f4a5b failed in /opt/venv/lib/python3.11/site-packages/x.py\nTraceback (most recent call last):\n  File "x.py", line 3';
const clean = (out) => !/[0-9a-f]{8}-[0-9a-f]{4}-/i.test(out) && !/\/opt|site-packages|\.py/.test(out) && !/Traceback|File "/.test(out);

test('REQ-044 planted: a note passed through unchanged leaks and the check catches it', () => {
  assert.equal(clean(planted(LEAK)), false);
});

test('REQ-044 real: the Genie-off note is plain and a plain sentence is kept', () => {
  assert.equal(clean(real(LEAK)), true);
  assert.equal(real('No model is set up for this App.'), 'No model is set up for this App.');
});
