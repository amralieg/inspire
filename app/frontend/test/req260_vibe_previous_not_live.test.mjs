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

const RAW_TABLE = 'inspire_kinds_rc7._inspire.inspire_kinds_rc7__inspire_sales_transactions__n01_u02__implement_scope__v9';
const RAW_ERROR = `[TABLE_OR_VIEW_NOT_FOUND] The table or view \`${RAW_TABLE}\` cannot be found. GRANT SELECT ON TABLE ${RAW_TABLE} TO \`sp-1\``;
const NOT_PERSON_FACING = [/TABLE_OR_VIEW_NOT_FOUND/, /\bGRANT\b/i, /\b\w+\.\w+\.\w+\b/, /__\w+__/, /inspire_kinds/, /\[[A-Z_]{4,}\]/];
const noRawText = (text) => { for (const bad of NOT_PERSON_FACING) assert.doesNotMatch(text, bad); };

test('REQ-260: the Vibes choices show no raw table name, TABLE_OR_VIEW_NOT_FOUND or GRANT SQL, live or not', () => {
  for (const isLive of [true, false]) for (const inPlace of [true, false]) {
    for (const choice of vibePreviousChoices(8, 9, inPlace, isLive)) noRawText(`${choice.label} ${choice.text}`);
  }
});

test('REQ-260: the Build page version lines show no raw table name or GRANT SQL even when a version failed with a raw error', () => {
  const histories = [
    [{ spec_version: 8, status: 'failed', error: RAW_ERROR, message: RAW_ERROR, asset_status: { app: { state: 'failed', error: RAW_ERROR, spec_version: 8 } }, published: false }],
    [{ spec_version: 7, status: 'completed', published: true, error: RAW_ERROR }, { spec_version: 8, status: 'failed', error: RAW_ERROR }],
    SIDE_ONLY,
  ];
  for (const history of histories) {
    const lines = appVersionLines(history);
    noRawText(`${lines.live} ${lines.side}`);
    const isLive = liveAppVersion(history) != null;
    if (!lines.live) assert.equal(isLive, false);
    for (const choice of vibePreviousChoices(8, 9, false, isLive)) noRawText(`${choice.label} ${choice.text}`);
  }
});
