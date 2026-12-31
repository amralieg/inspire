// REQ-593b, REQ-593d, REQ-594i, REQ-AUD-01, REQ-AUD-03: a one-row walk records the served asset names so the hash can be compared with the build.
import test from 'node:test';
import assert from 'node:assert/strict';
import { servedAssets } from '../rowwalk.mjs';

test('servedAssets returns the file name of every script and stylesheet the page loads', async () => {
  const els = [{ src: 'https://app.example/assets/index-AAA.js' }, { href: 'https://app.example/assets/index-BBB.css' }];
  const page = { evaluate: async (fn) => { globalThis.document = { querySelectorAll: () => els }; try { return fn(); } finally { delete globalThis.document; } } };
  assert.deepEqual(await servedAssets(page), ['index-AAA.js', 'index-BBB.css']);
});
