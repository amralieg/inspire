// REQ-104: Build next: Build Now is the highlighted button, builds with the current App's settings and never opens the wizard; Build custom opens the wizard.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { HARNESS_SETTINGS, HARNESS_SESSION_ID, OWNER, builtSpec } from './implementFixtures.js';
import { specForSibling } from '../../src/lib/implementWizard.js';

const real = fs.readFileSync(new URL('../../src/components/BuildNext.jsx', import.meta.url), 'utf8');
const SIBLING = { id: 'N01-U02', Name: 'Score upsell', use_case: 'Score upsell', statement: 'Sell more', primary_table: 'main.s.orders', tables_involved: 'main.s.orders' };

// The list of broken expectations for a BuildNext source, empty when the ask holds.
const brokenButtons = (jsx) => {
  const out = [];
  if (!/const BUILD_NOW_BUTTON = '[^']*bg-primary-solid[^']*'/.test(jsx)) out.push('Build Now is not highlighted');
  const custom = jsx.match(/const BUILD_CUSTOM_BUTTON = '[^']*'/);
  if (!custom || /bg-primary-solid/.test(custom[0])) out.push('Build custom is highlighted or missing');
  const at = jsx.indexOf('const buildNow = async');
  const end = at < 0 ? -1 : jsx.indexOf('\n  };', at); // the function ends at its closing brace, however long it grows
  const body = end < 0 ? '' : jsx.slice(at, end);
  if (!/\/api\/inspire\/implement\/submit/.test(body)) out.push('Build Now does not submit');
  if (/onBuildCustom/.test(body)) out.push('Build Now opens the wizard');
  if (!/data-build-custom=\{row\.id\} onClick=\{\(\) => onBuildCustom\(/.test(jsx)) out.push('Build custom does not open the wizard');
  return out;
};

test('must-fail: Build Now opening the wizard, or Build custom highlighted, is caught', () => {
  assert.ok(brokenButtons(real.replace('const buildNow = async (row) => {', 'const buildNow = async (row) => { onBuildCustom(ucOf(row));')).includes('Build Now opens the wizard'));
  assert.ok(brokenButtons(real.replace(/(const BUILD_CUSTOM_BUTTON = ')/, "$1bg-primary-solid ")).includes('Build custom is highlighted or missing'));
});

test('must-keep: the real BuildNext has a highlighted Build Now that submits, and a Build custom that opens the wizard', () => {
  assert.deepEqual(brokenButtons(real), []);
});

test('must-keep: the spec Build Now submits carries the current App settings and the sibling id', () => {
  const live = builtSpec();
  live.outputs.app_look = { ...live.outputs.app_look, accent: 'teal' };
  const spec = specForSibling(live, SIBLING, { warehouseId: HARNESS_SETTINGS.warehouseId, inspireDatabase: HARNESS_SETTINGS.inspireDatabase, sessionId: HARNESS_SESSION_ID, owner: OWNER });
  assert.equal(spec.use_case_id, 'N01-U02');
  assert.equal(spec.outputs.app_look.accent, 'teal');
  assert.equal(spec.based_on_version, null);
});
