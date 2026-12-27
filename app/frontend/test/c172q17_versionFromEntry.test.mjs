import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { liveAppVersion, newestAppVersion, shownSideAppVersion } from '../src/lib/implementWizard.js';

const src = readFileSync(new URL('../src/lib/implementWizard.js', import.meta.url), 'utf8');

test('the version-from-entry expression exists once', () => {
  assert.equal((src.match(/spec_version \?\? (live|row\?)\.spec_version/g) || []).length, 1);
});

test('live, side and newest App versions still read the entry version, falling back to the row version', () => {
  const done = (spec_version, app) => ({ spec_version, asset_status: { app } });
  assert.equal(newestAppVersion([done(3, { spec_version: 2 })]), 2);
  assert.equal(newestAppVersion([done(3, {})]), 3);
  assert.equal(liveAppVersion([]), null);
  assert.equal(shownSideAppVersion([]), null);
});
