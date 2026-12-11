// C47 pin REQ-019: a built use case card offers Open MVP plus a link to each built asset (Open App, Open Dashboard, ...).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { built } from './implementFixtures.js';
import { cardAssetLinks } from '../../src/lib/implementControl.js';

const src = (rel) => fs.readFileSync(new URL(rel, import.meta.url), 'utf8');

test('REQ-019: a built card links Open App, Open Dashboard, Open Genie Agent and Open alert, each to its https URL', () => {
  const latest = { ...built(), asset_status: JSON.parse(built().asset_status) };
  assert.deepEqual(cardAssetLinks(latest).map((l) => [l.label, l.url]), [
    ['Open App', 'https://churn-desk-1.aws.databricksapps.com'],
    ['Open Dashboard', 'https://workspace.example.com/dashboardsv3/d1/published'],
    ['Open Genie Agent', 'https://workspace.example.com/genie/rooms/g1'],
    ['Open alert', 'https://workspace.example.com/sql/alerts-v2/a1'],
  ]);
  assert.deepEqual(cardAssetLinks({ ...latest, alert_id: '', alert_url: '' }).map((l) => l.id), ['app', 'dashboard', 'genie_space'], 'an asset that was not built has no link');
});

test('REQ-019: the card actions render Open MVP for a built MVP and one anchor per asset link', () => {
  const actions = src('../../src/components/ImplementCardActions.jsx');
  assert.match(actions, /status\?\.kind === 'mvp' && typeof onOpen === 'function'/, 'Open MVP shows for an MVP status');
  assert.match(actions, /<ArrowRight size=\{14\} \/> Open MVP/);
  assert.match(actions, /assets\.map\(\(link\) => \(\s*<a key=\{link\.id\} href=\{link\.url\}[\s\S]*?data-card-asset=\{link\.id\}>\s*\{link\.label\}/, 'each asset link is an anchor labelled by the link');
  const row = src('../../src/components/results/UseCaseRow.jsx');
  assert.match(row, /if \(kind === 'mvp'\) return \{ label: 'Open MVP', run: onOpenMvp \|\| onImplement \|\| null, primary: true \}/, 'the row cell of a built MVP says Open MVP');
});

test('REQ-019: an asset URL that is not https, or an asset that was not delivered, gets no link', () => {
  const latest = { ...built(), asset_status: JSON.parse(built().asset_status) };
  const unsafe = { ...latest, app_url: 'javascript:alert(1)', dashboard_url: 'http://workspace.example.com/d1' };
  assert.deepEqual(cardAssetLinks(unsafe).map((l) => l.id), ['genie_space', 'alert'], 'only https links reach the card');
  assert.equal(cardAssetLinks(null).length, 0, 'a card with no build has no links');
});
