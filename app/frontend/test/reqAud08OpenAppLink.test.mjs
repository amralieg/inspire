// REQ-AUD-08 (Amr 27 Nov): "if you have an app deployed for a use case show it to me, I want to run it".
// A built use case that has a deployed App shows an Open App link to that App's own https URL; no App, or a non-https URL, shows none.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cardAssetLinks } from '../src/lib/implementControl.js';
import { readFileSync } from 'node:fs';

const BUILT = { app_name: 'uc-app-1', app_url: 'https://uc-app-1.example.apps.test/' };

test('REQ-AUD-08: a deployed App gives an Open App link to its own URL', () => {
  const links = cardAssetLinks({ ...BUILT, status: 'ready' });
  const app = links.find((l) => l.id === 'app');
  assert.ok(app, 'an app link is offered');
  assert.equal(app.label, 'Open App');
  assert.equal(app.url, BUILT.app_url);
});

test('REQ-AUD-08: no App, or a URL that is not https, offers no Open App link', () => {
  assert.equal(cardAssetLinks({ status: 'ready' }).some((l) => l.id === 'app'), false);
  assert.equal(cardAssetLinks({ ...BUILT, app_url: 'http://plain.example/' }).some((l) => l.id === 'app'), false);
  assert.equal(cardAssetLinks(null).length, 0);
});

test('REQ-AUD-08: the Run page renders the link as an anchor to latest.app_url that opens in a new tab', () => {
  const src = readFileSync(new URL('../src/pages/ImplementPage.jsx', import.meta.url), 'utf8');
  assert.match(src, /data-open-app=""\s+href=\{latest\.app_url\}\s+target="_blank"/);
});
