import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const genie = readFileSync(join(here, '..', 'src', 'Genie.jsx'), 'utf8');
const body = genie.match(/export function plainOffNote[\s\S]*?\n}\n/)[0].replace('export ', '');
const plainOffNote = new Function(`${body}; return plainOffNote;`)();

test("REQ-152: the Genie API's export-proto error is never shown as the reason Ask is off", () => {
  const raw = "Ask Genie is off because this use case's Genie Agent is not ready: Invalid export proto: data_sources.tables must be sorted by identifier";
  const out = plainOffNote(raw);
  assert.doesNotMatch(out, /export proto|sorted|data_sources/i);
  assert.match(out, /Genie space/);
});

test('REQ-152: an ordinary off note passes through unchanged', () => {
  assert.equal(plainOffNote('No model is set up for this App.'), 'No model is set up for this App.');
});
