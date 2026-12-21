// REQ-399 (c138g25): Explain on a record fills "Why it is flagged" in place; the Genie panel does not open and the thread is not written.
// Source-level proof that runs without a browser; the rendered journey is the REQ-399 test in work.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const RECORDS = read('Records.jsx');
const GENIE = read('Genie.jsx');
const APP = read('App.jsx');

test('the record Explain asks for an in-place answer and shows it under Why it is flagged (must-fail and must-keep)', () => {
  assert.match(RECORDS, /onExplain\('record', title, \{[^}]*key: linkKey \}, \{ inPlace: true \}\)/, 'Explain on a record passes inPlace');
  assert.match(RECORDS, /<ExplainedAnswer explained=\{explained\} \/>/, 'the answer renders inside the Why block');
  assert.match(RECORDS, /explained\.state === 'failed'[\s\S]{0,200}Try Explain again/, 'a failure is told in place, with a retry');
});

test('an in-place explain neither opens the panel nor pins it, and the thread is not written (must-fail and must-keep)', () => {
  assert.match(APP, /const explain = \(request\) => \{ if \(!request\.inPlace\) openGenie\(\); return genie\.explain\(request\); \};/);
  const at = GENIE.indexOf('const explain = useCallback(');
  const body = GENIE.slice(at, GENIE.indexOf('}, [send, sendAgent]);', at));
  const inPlace = body.slice(body.indexOf('if (inPlace)'), body.indexOf('setPinned(k)'));
  assert.match(inPlace, /return send\(k, you, \(id\) => explainGenie\(\{ \.\.\.body, conversation_id: id \}\), true\);/, 'quiet send, never the agent path');
  assert.ok(body.indexOf('if (inPlace)') < body.indexOf('setPinned(k)'), 'the in-place return comes before the pin');
  // The quiet send writes no thread message and no failure card.
  const send = GENIE.slice(GENIE.indexOf('const send = useCallback('), GENIE.indexOf('const sendAgent = useCallback('));
  assert.match(send, /if \(!quiet\) edit\(k,/);
  assert.match(send, /if \(msg && !quiet\) update\(/);
  assert.match(send, /if \(quiet\) return null;/);
  // The Explain button outside a record (a chart, a KPI) keeps opening the panel.
  assert.ok(body.includes('setPinned(k)'), 'a non-in-place Explain still pins and opens Genie');
});
