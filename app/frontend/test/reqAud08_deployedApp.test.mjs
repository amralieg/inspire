// REQ-AUD-08 pin: "if you have an app deployed for a use case show it to me": a use case whose App is deployed shows an Open App link to its https URL; one without a deployed App shows none.
import test from 'node:test';
import assert from 'node:assert/strict';
import { built } from './ui/implementFixtures.js';
import { cardAssetLinks } from '../src/lib/implementControl.js';

const latest = () => ({ ...built(), asset_status: JSON.parse(built().asset_status) });
const appLinks = (l) => cardAssetLinks(l).filter((x) => x.id === 'app');

test('REQ-AUD-08: a deployed App is shown as Open App to its https URL', () => {
  assert.deepEqual(appLinks(latest()).map((l) => [l.label, l.url]), [['Open App', 'https://churn-desk-1.aws.databricksapps.com']]);
});

test('REQ-AUD-08: no App deployed, or a URL that is not https, shows no Open App link', () => {
  assert.deepEqual(appLinks({ ...latest(), app_url: '', app_name: '' }), [], 'no App built');
  assert.deepEqual(appLinks({ ...latest(), app_url: 'http://churn-desk-1.example.com' }), [], 'an http URL is never offered');
});
