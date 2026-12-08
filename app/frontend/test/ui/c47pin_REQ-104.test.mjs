// C47 pin REQ-104: Build next on the Build page: one highlighted 'Build Now' that builds with the current App's settings (no wizard), and a 'Build custom' that opens the wizard.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { HARNESS_SETTINGS, HARNESS_SESSION_ID, OWNER, builtSpec } from './implementFixtures.js';
import { specForSibling } from '../../src/lib/implementWizard.js';

const jsx = fs.readFileSync(new URL('../../src/components/BuildNext.jsx', import.meta.url), 'utf8');
const SIBLING = { id: 'N01-U02', Name: 'Score upsell', use_case: 'Score upsell', statement: 'Sell more', primary_table: 'main.s.orders', tables_involved: 'main.s.orders' };

test('REQ-104: Build Now builds the sibling with the current App\'s settings and its own use case id, no wizard', () => {
  const live = builtSpec();
  live.outputs.app_look = { ...live.outputs.app_look, accent: 'teal' };
  live.outputs.app_options = { ...live.outputs.app_options, marker: 'kept' };
  const spec = specForSibling(live, SIBLING, { warehouseId: HARNESS_SETTINGS.warehouseId, inspireDatabase: HARNESS_SETTINGS.inspireDatabase, sessionId: HARNESS_SESSION_ID, owner: OWNER });
  assert.equal(spec.use_case_id, 'N01-U02', 'the sibling is what is built');
  assert.equal(spec.outputs.app_look.accent, 'teal', 'the App look is the current App\'s');
  assert.equal(spec.outputs.app_options.marker, 'kept', 'the App options are the current App\'s');
  assert.equal(spec.based_on_version, null, 'a new use case, not a new version of the App');
  assert.equal(specForSibling(null, SIBLING), null, 'no current App, no Build Now spec');
});

test('REQ-104: Build Now is the highlighted button and submits straight away; Build custom is the outline button that opens the wizard', () => {
  assert.match(jsx, /const BUILD_NOW_BUTTON = '[^']*bg-primary-solid[^']*'/, 'Build Now is the primary (highlighted) button');
  assert.doesNotMatch(jsx.match(/const BUILD_CUSTOM_BUTTON = '[^']*'/)[0], /bg-primary-solid/, 'Build custom is not highlighted');
  assert.match(jsx, /data-build-now=\{row\.id\}[\s\S]*?onClick=\{\(\) => buildNow\(row\)\}[\s\S]*?'Build Now'/);
  assert.match(jsx, /data-build-custom=\{row\.id\} onClick=\{\(\) => onBuildCustom\(ucOf\(row\)\)\}[\s\S]*?Build custom/);
  const buildNow = jsx.slice(jsx.indexOf('const buildNow = async'), jsx.indexOf('const buildNow = async') + 2600);
  assert.match(buildNow, /specForSibling\(liveSpecs\[focusId\]/, 'built from the current App\'s spec');
  assert.match(buildNow, /\/api\/inspire\/implement\/submit/, 'submits directly');
  assert.doesNotMatch(buildNow, /onBuildCustom/, 'Build Now never opens the wizard');
});
