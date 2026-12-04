// C38 d02_3: after a failed build the tiles settle, and the header counts one list.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { implementState } from '../src/lib/implementWizard.js';
import { buildSummary } from '../src/lib/implementControl.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const latest = JSON.parse(readFileSync(fileURLToPath(new URL('./fixtures/implement_untrusted_published.json', import.meta.url)), 'utf8'));
const item = (row) => ({ state: implementState(row, null), latest: row, notebook: null, uc: {}, name: 'x' });

test('RC7W-W6b-04: a failed build shows no "Checking" tile', () => {
  const page = read('../src/pages/ImplementPage.jsx');
  const tower = read('../src/components/ImplementControlTower.jsx');
  assert.match(page, /checkingOf: latest\?\.status === 'failed' \? null/, 'the page tells the tiles the build failed');
  assert.match(tower, /unchecked: \{ label: 'Not checked'/);
  assert.match(tower, /checkingOf === null \? TILE_LOOK\.unchecked/, 'a failed build settles an unchecked tile to Not checked');
});

test('RC7W-W6b-06: header total equals the listed cards and equals ready + not trusted + failed + building', () => {
  const ready = { ...latest, status: 'ready', asset_status: {}, app_url: '' };
  const building = { ...latest, status: 'running', asset_status: {}, app_url: '' };
  const failed = { ...latest, status: 'failed', asset_status: {}, app_url: '' };
  const items = [item(ready), item(latest), item(failed), item(building)];
  const s = buildSummary(items);
  assert.equal(s.mvps, items.length, 'one total: the cards listed');
  assert.equal(s.ready + s.untrusted + s.failed + s.building.length + s.vibeHeld + s.unmet + s.heldOther, s.mvps);
  assert.match(read('../src/pages/ImplementPage.jsx'), /<Counter value=\{summary\.mvps\} label="MVPs" \/>/, 'the MVPs counter is the same total as "N of M MVPs ready"');
});
