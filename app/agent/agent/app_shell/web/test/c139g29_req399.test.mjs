// REQ-399 (c139g29, PRESENT): Explain on a record fills "Why it is flagged" in place; the Genie panel does not open and the thread is not written.
// The checker reads Records.jsx, App.jsx and Genie.jsx; each must-fail case plants a mutation of the real source that the checker must flag.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const REAL = { records: read('Records.jsx'), app: read('App.jsx'), genie: read('Genie.jsx') };

function violations({ records, app, genie }) {
  const out = [];
  if (!/explainInPlace\(onExplain, title, \{[^}]*key: linkKey \}\)/.test(records)) out.push('record-explain-not-in-place');
  if (!/<ExplainedAnswer explained=\{explained\} \/>/.test(records)) out.push('answer-not-in-why-block');
  if (!/const explain = \(request\) => routeExplain\(request, openGenie, genie\.explain\);/.test(app)) out.push('panel-opens-for-in-place');
  const at = genie.indexOf('const explain = useCallback(');
  const body = genie.slice(at, genie.indexOf('}, [send, sendAgent]);', at));
  const inPlace = body.slice(body.indexOf('if (inPlace)'), body.indexOf('setPinned(k)'));
  if (!/return send\(k, you, \(id\) => explainGenie\(\{ \.\.\.body, conversation_id: id \}\), true\);/.test(inPlace)) out.push('in-place-not-quiet');
  if (!(body.indexOf('if (inPlace)') >= 0 && body.indexOf('if (inPlace)') < body.indexOf('setPinned(k)'))) out.push('in-place-after-pin');
  const send = genie.slice(genie.indexOf('const send = useCallback('), genie.indexOf('const sendAgent = useCallback('));
  if (!/if \(!quiet\) edit\(k,/.test(send)) out.push('quiet-writes-thread');
  if (!/if \(msg && !quiet\) update\(/.test(send)) out.push('quiet-writes-answer');
  if (!/if \(quiet\) return null;/.test(send)) out.push('quiet-writes-failure-card');
  return out;
}
const swap = (key, from, to) => { assert.ok(REAL[key].includes(from), `mutation anchor exists: ${from}`); return { ...REAL, [key]: REAL[key].replace(from, to) }; };

test('REQ-399 must-keep: the real source explains in place, opens no panel and writes no thread', () => {
  assert.deepEqual(violations(REAL), []);
});

test('REQ-399 must-fail: Explain on a record that is not in place is caught', () => {
  assert.ok(violations(swap('records', 'explainInPlace(onExplain, title,', "onExplain('record', title,")).includes('record-explain-not-in-place'));
});

test('REQ-399 must-fail: opening the Genie panel for an in-place Explain is caught', () => {
  assert.ok(violations(swap('app', 'routeExplain(request, openGenie, genie.explain)', '(openGenie(), genie.explain(request))')).includes('panel-opens-for-in-place'));
});

test('REQ-399 must-fail: an in-place Explain that writes the thread (not quiet) is caught', () => {
  assert.ok(violations(swap('genie', 'explainGenie({ ...body, conversation_id: id }), true);', 'explainGenie({ ...body, conversation_id: id }));')).includes('in-place-not-quiet'));
  assert.ok(violations(swap('genie', 'if (!quiet) edit(k,', 'edit(k,')).includes('quiet-writes-thread'));
  assert.ok(violations(swap('genie', 'if (msg && !quiet) update(', 'if (msg) update(')).includes('quiet-writes-answer'));
});

test('REQ-399 must-fail: the answer not shown inside the Why block is caught', () => {
  assert.ok(violations(swap('records', '<ExplainedAnswer explained={explained} />', '')).includes('answer-not-in-why-block'));
});
