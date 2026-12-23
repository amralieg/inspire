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

test('REQ-044: the Ask the data card in the kind layouts also goes through plainOffNote', () => {
  const kind = src('KindLayouts.jsx');
  assert.match(kind, /plainOffNote\(chat\.info\.note\)/);
  assert.match(kind, /plainOffNote\(genie\.mode\?\.note\)/);
  assert.doesNotMatch(kind, /chat\.info\.note \|\|/);
});
