import test from 'node:test';
import assert from 'node:assert/strict';
import { built } from './implementFixtures.js';
import { cardAssetLinks } from '../../src/lib/implementControl.js';
import { workspaceNotebookUrl } from '../../src/lib/workspaceLinks.js';

const latest = () => ({ ...built(), asset_status: JSON.parse(built().asset_status) });
const NB = workspaceNotebookUrl('https://ws.example.com', '/Users/someone/inspire/AI01-UC01');

test('REQ-019: a built MVP card links every built asset, its notebook included, after the outputs', () => {
  const links = cardAssetLinks(latest(), NB);
  assert.ok(links.length >= 2, JSON.stringify(links));
  assert.deepEqual(links[links.length - 1], { id: 'notebook', label: 'Open notebook', url: NB });
  assert.deepEqual(links.slice(0, -1), cardAssetLinks(latest()));
});

test('REQ-019: no notebook link without a built output or without a workspace address', () => {
  assert.deepEqual(cardAssetLinks({}, NB), []);
  assert.ok(!cardAssetLinks(latest(), '').some((l) => l.id === 'notebook'));
});
