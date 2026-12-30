import test from 'node:test';
import assert from 'node:assert/strict';
import { cardAssetLinks } from '../src/lib/implementControl.js';

test('REQ-AUD-08: a use case with a deployed App shows an Open App link to it, and one without shows none', () => {
  const deployed = { app_name: 'inspire-n01-u01', app_url: 'https://inspire-n01-u01.example.com' };
  assert.deepEqual(cardAssetLinks(deployed).filter((l) => l.id === 'app'), [{ id: 'app', label: 'Open App', url: deployed.app_url }]);
  assert.deepEqual(cardAssetLinks({ app_name: 'x', app_url: '' }).filter((l) => l.id === 'app'), []);
  assert.deepEqual(cardAssetLinks({}), []);
});
