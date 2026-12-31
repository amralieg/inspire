import test from 'node:test';
import assert from 'node:assert/strict';
import { showScreen } from '../walklib.mjs';

function fakePage(present) {
  const log = [];
  const loc = (sel) => ({
    first: () => loc(sel),
    waitFor: async () => { if (!present.includes(sel)) throw new Error('absent'); },
    check: async () => log.push(`check ${sel}`),
    click: async () => log.push(`click ${sel}`),
    count: async () => (present.includes(sel) ? 1 : 0),
  });
  return { log, page: { locator: loc } };
}

test('REQ-067: the walk accepts the first-open MVP dialog and leaves the Genie view for the Screen view before reading KPI tiles', async () => {
  const { page, log } = fakePage(['[data-mvp-ack]', '[data-mvp-continue]', '[data-mode-switch] [data-mode="screen"]']);
  await showScreen(page);
  assert.deepEqual(log, ['check [data-mvp-ack]', 'click [data-mvp-continue]', 'click [data-mode-switch] [data-mode="screen"]']);
});

test('REQ-067: with no dialog and no switch nothing is clicked', async () => {
  const { page, log } = fakePage([]);
  await showScreen(page);
  assert.deepEqual(log, []);
});

import { viaProxy } from '../walklib.mjs';

test('REQ-067 REQ-199: a built App on its own host is reached through the walk App origin with the built-App header', () => {
  const app = 'http://[::1]:4000';
  const got = viaProxy('https://inspire-mvp-x-7474654331476930.aws.databricksapps.com/api/filters?a=1', app);
  assert.deepEqual(got, { url: 'http://[::1]:4000/api/filters?a=1', headers: { 'X-Walk-Built-App': 'inspire-mvp-x-7474654331476930.aws.databricksapps.com' } });
  assert.equal(viaProxy('http://[::1]:4000/api/x', app), null);
  assert.equal(viaProxy('https://example.com/x', app), null);
});
