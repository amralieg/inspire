import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { genieModeOf, genieOn } from '../src/genieAsk.js';

const here = dirname(fileURLToPath(import.meta.url));
const src = (file) => readFileSync(join(here, '..', 'src', file), 'utf8');
const app = { pages: [{ id: 'n01', genie: { enabled: false, agent: false } }] };

test('REQ-152: the agent mode held for a page turns Ask on with no space', () => {
  const mode = genieModeOf(app, 'n01', { n01: { mode: 'agent' } });
  assert.equal(mode, 'agent');
  assert.equal(genieOn(app, 'n01', mode), true);
  assert.equal(genieModeOf(app, 'n01', {}), '');
});

test('REQ-152: the Ask button reads the page mode from the Genie state', () => {
  assert.match(src('AskGenie.jsx'), /genieOn\(app, page, genieModeOf\(app, page, modes\)\)/);
  assert.match(src('App.jsx'), /modes: genie\.modes/);
});
