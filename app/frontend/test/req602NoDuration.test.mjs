// REQ-602: a wait in the Discover wizard never names a duration (it can be longer); it shows a progress bar instead.
// Pins every wizard component and the shared wait component, not only the Classify step.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'components');
const DURATION = /takes?\s+(about\s+|around\s+)?a\s+(minute|few\s+minutes)|up\s+to\s+a\s+minute|about\s+a\s+minute|may\s+take\s+a\s+minute/i;

test('REQ-602: no wizard step and no shared wait component promises a duration', () => {
  const dir = path.join(SRC, 'startWizard');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.jsx')).map((f) => path.join(dir, f)).concat(path.join(SRC, 'BusyNote.jsx'));
  assert.ok(files.length > 10, 'the wizard step files were found');
  const hits = files.flatMap((f) => fs.readFileSync(f, 'utf8').split('\n').map((l, i) => (DURATION.test(l) ? `${path.basename(f)}:${i + 1}: ${l.trim()}` : '')).filter(Boolean));
  assert.deepEqual(hits, [], 'a wait shows a bar or the time so far, never "takes a minute"');
});
