import test from 'node:test';
import assert from 'node:assert/strict';
import { built } from './implementFixtures.js';
import { cardAssetLinks } from '../../src/lib/implementControl.js';

const idOnly = () => ({ ...built(), asset_status: { ...JSON.parse(built().asset_status), dashboard: { state: 'ready' } }, dashboard_url: '', genie_space_url: '', alert_url: '' });

test('REQ-019: a built asset saved with only its id still gets its card link, built from the workspace host', () => {
  assert.deepEqual(cardAssetLinks(idOnly(), 'https://ws.example.com/').map((l) => [l.label, l.url]), [
    ['Open App', 'https://churn-desk-1.aws.databricksapps.com'],
    ['Open Dashboard', 'https://ws.example.com/dashboardsv3/d1/published'],
    ['Open Genie Agent', 'https://ws.example.com/genie/rooms/g1'],
    ['Open alert', 'https://ws.example.com/sql/alerts-v2/a1'],
  ]);
});

test('REQ-019: a stored URL wins over the host, and no host or a non-https host gives no made-up link (must-keep)', () => {
  const latest = { ...built(), asset_status: JSON.parse(built().asset_status) };
  assert.equal(cardAssetLinks(latest, 'https://other.example.com').find((l) => l.id === 'dashboard').url, 'https://workspace.example.com/dashboardsv3/d1/published');
  assert.deepEqual(cardAssetLinks(idOnly()).map((l) => l.id), ['app']);
  assert.deepEqual(cardAssetLinks(idOnly(), 'http://ws.example.com').map((l) => l.id), ['app']);
  assert.deepEqual(cardAssetLinks({ ...idOnly(), dashboard_id: '' }, 'https://ws.example.com').map((l) => l.id), ['app', 'genie_space', 'alert']);
});
