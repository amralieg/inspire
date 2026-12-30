// REQ-260: the Vibes step never says "stays live" or "Keep vN live" for a version the Build page lists as "not live yet".
import test from 'node:test';
import assert from 'node:assert/strict';
import { vibePreviousChoices, liveAppVersion, appVersionLines } from '../src/lib/implementWizard.js';

const SIDE_ONLY = [{ spec_version: 8, status: 'completed', asset_status: { app: { state: 'completed', spec_version: 8 } }, published: false }];

test('a live version keeps the Keep vN live wording (must-keep)', () => {
  const [keep, remove] = vibePreviousChoices(3, 4, false, true);
  assert.equal(keep.label, 'Keep v3 live');
  assert.match(remove.text, /v3 stays live until v4 is built/);
});

test('a version that is not live is never called live (REQ-260)', () => {
  const [keep, remove] = vibePreviousChoices(8, 9, false, false);
  assert.doesNotMatch(`${keep.label} ${keep.text} ${remove.label} ${remove.text}`, /\blive\b/i);
  assert.match(keep.label, /^Keep v8/);
  assert.match(remove.label, /^Remove v8 once v9 is ready/);
});

test('the Build page and the Vibes choice agree: no live version means no live wording', () => {
  const history = [{ spec_version: 8, status: 'completed' }];
  const lines = appVersionLines(history);
  const isLive = liveAppVersion(history) != null;
  if (!lines.live) assert.equal(isLive, false);
  const [keep] = vibePreviousChoices(8, 9, false, isLive);
  if (!isLive) assert.doesNotMatch(keep.label, /live/i);
});
