// REQ-044: Ask Genie-off text never shows a UUID, a space id, a file path or a traceback.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = (file) => readFileSync(join(here, '..', 'src', file), 'utf8');
const genie = src('Genie.jsx');
const body = genie.match(/export function plainOffNote[\s\S]*?\n}\n/);
const plainOffNote = body ? new Function(`${body[0].replace('export ', '')}; return plainOffNote;`)() : () => { throw new Error('plainOffNote is missing'); };

const LEAK = 'Genie off: space 01ef2a3b-4c5d-6e7f-8a9b-0c1d2e3f4a5b failed in /opt/venv/lib/python3.11/site-packages/x.py\nTraceback (most recent call last):\n  File "/opt/venv/app.py", line 3, in <module>\nValueError: boom';

test('the Genie-off note drops UUIDs, paths and tracebacks', () => {
  const out = plainOffNote(LEAK);
  assert.doesNotMatch(out, /[0-9a-f]{8}-[0-9a-f]{4}-/i);
  assert.doesNotMatch(out, /\/opt|\/lib|site-packages|\.py/);
  assert.doesNotMatch(out, /Traceback|File "/);
  assert.equal(plainOffNote('No model is set up for this App.'), 'No model is set up for this App.');
});

test('every Genie-off text site goes through plainOffNote', () => {
  assert.match(genie, /offNote = plainOffNote\(info\.note\)/);
  assert.match(genie, /modeNote = plainOffNote\(mode\?\.note\)/);
  assert.match(src('AskMode.jsx'), /plainOffNote\(genieOf\(app, page\.id\)\.note\)/);
  assert.doesNotMatch(genie, /\{(info|mode)\??\.note\}/);
});

test('REQ-044: a dashless id, a relative or home path and an inline traceback are dropped too', () => {
  const out = plainOffNote('Genie off: space 01ef2c3a4b5d6e7f8091a2b3c4d5e6f7 failed in .venv/lib/python3.10/x.py and ~/envs/app/bin/python. Traceback (most recent call last): boom');
  assert.equal(out, 'Genie off: space failed in and');
  assert.equal(plainOffNote('Use and/or the other mode.'), 'Use and/or the other mode.');
});
