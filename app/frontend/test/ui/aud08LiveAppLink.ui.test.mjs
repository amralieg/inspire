import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cardAssetLinks } from '../../src/lib/implementControl.js';

const LIVE = 'https://churn-desk-1.aws.databricksapps.com';

test('REQ-AUD-08: a card whose newest build is not live still links the App that is deployed and live', () => {
  const latest = { status: 'failed', spec_version: 2, live_version: 1, app_url: '', live_app_url: LIVE, asset_status: {} };
  assert.deepEqual(cardAssetLinks(latest).map((l) => [l.id, l.label, l.url]), [['app', 'Open App', LIVE]]);
});

test('REQ-AUD-08: the live App link replaces the side App link of a newer build', () => {
  const latest = { status: 'ready', spec_version: 2, live_version: 1, app_url: 'https://side-app.aws.databricksapps.com', live_app_url: LIVE, asset_status: { app: { state: 'ready' } }, app_name: 'side-app' };
  assert.deepEqual(cardAssetLinks(latest).map((l) => l.url), [LIVE]);
});

test('REQ-AUD-08: a card that is its own live build keeps its own App link, and no live App means no link', () => {
  assert.deepEqual(cardAssetLinks({ status: 'ready', spec_version: 1, live_version: 1, app_url: LIVE, live_app_url: 'https://other.example.com', asset_status: {} }).map((l) => l.url), [LIVE]);
  assert.deepEqual(cardAssetLinks({ status: 'failed', spec_version: 2, live_version: 1, app_url: '', live_app_url: '', asset_status: {} }), []);
});

test('REQ-AUD-08: the history route sends the live row App URL', () => {
  assert.match(fs.readFileSync(new URL('../../../backend/implementRoutes.js', import.meta.url), 'utf8'), /live_app_url: live \? live\.app_url/);
});
