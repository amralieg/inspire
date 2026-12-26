import { readFileSync } from 'node:fs'; import test from 'node:test'; import assert from 'node:assert/strict';
import { downloadRunVerdict, appInfoVerdict, barVerdict, runIdIn, toRow, olderRunPick, appUrlFromBuild, VALUE_READY_SEL, VALUE_LOADING_SEL } from '../wcovVerdicts.mjs';
test('REQ-1601: a download of the run on screen passes, the newest run fails', () => {
  assert.equal(downloadRunVerdict({ shown: '42', urls: ['/api/inspire/docs/download?session_id=42&file=a.pdf'] }).verdict, 'PASS');
  assert.equal(downloadRunVerdict({ shown: '42', urls: ['/api/inspire/docs/download?session_id=99&file=a.pdf'] }).verdict, 'FAIL');
  assert.equal(downloadRunVerdict({ shown: '42', urls: ['/a?session_id=42', '/b?session_id=99'] }).verdict, 'FAIL');
  assert.equal(downloadRunVerdict({ shown: '42', urls: ['blob:x'] }).verdict, 'UNPROVEN');
  assert.equal(runIdIn('/api/sessions/7/file'), '7');
});
test('REQ-1228: GET /api/app must be 200 with a JSON object', () => {
  assert.equal(appInfoVerdict({ status: 200, isObject: true }).verdict, 'PASS');
  assert.equal(appInfoVerdict({ status: 500, isObject: true, head: 'x' }).verdict, 'FAIL');
  assert.equal(appInfoVerdict({ status: 200, isObject: false, head: '<html' }).verdict, 'FAIL');
});
test('REQ-1260 and REQ-1389: a timing at or over 3000 ms, or none, fails', () => {
  assert.equal(barVerdict('preflight', 2999).verdict, 'PASS');
  assert.equal(barVerdict('preflight', 3000).verdict, 'FAIL');
  assert.equal(barVerdict('list bar', 9000).verdict, 'FAIL');
  assert.equal(barVerdict('list bar', NaN).verdict, 'FAIL');
  assert.equal(barVerdict('list bar', 800, 500).verdict, 'FAIL');
});
test('toRow maps FAIL to an error row and UNPROVEN to AMBER', () => {
  assert.ok(toRow({ verdict: 'FAIL', detail: 'x' }).error);
  assert.equal(toRow({ verdict: 'UNPROVEN', detail: 'x' }).rag, 'AMBER');
});
test('REQ-1601: the older run is picked, and a download naming the newest run fails', () => {
  assert.deepEqual(olderRunPick(['5', '9', '7']), { newest: '9', shown: '7' });
  assert.deepEqual(olderRunPick(['1797687145569816935', '1797687145569816999']), { newest: '1797687145569816999', shown: '1797687145569816935' });
  const one = olderRunPick(['9']); assert.equal(one.verdict, 'UNPROVEN'); assert.equal(toRow(one).rag, 'AMBER');
  assert.equal(olderRunPick([]).verdict, 'UNPROVEN');
  const base = { shown: '7', newest: '9' };
  assert.equal(downloadRunVerdict({ ...base, urls: ['/api/inspire/docs/download?session_id=9&file=a.pdf'] }).verdict, 'FAIL');
  assert.equal(downloadRunVerdict({ ...base, urls: ['/d?session_id=7'], names: ['run_9_docs.pdf'] }).verdict, 'FAIL');
  assert.equal(downloadRunVerdict({ ...base, urls: ['/d?session_id=7', '/d?session_id=9'] }).verdict, 'FAIL');
  assert.equal(downloadRunVerdict({ ...base, urls: ['/d?session_id=7'], names: ['a.pdf'] }).verdict, 'PASS');
  assert.equal(downloadRunVerdict({ shown: '9', newest: '9', urls: ['/d?session_id=9'] }).verdict, 'UNPROVEN');
});
test('REQ-1228: the App URL comes only from the build result or the flag', () => {
  assert.equal(appUrlFromBuild({ result: { app_url: 'https://x-1.aws.databricksapps.com/' } }), 'https://x-1.aws.databricksapps.com');
  assert.equal(appUrlFromBuild('{"appUrl":"https://y.databricksapps.com"}'), 'https://y.databricksapps.com');
  assert.equal(appUrlFromBuild({ app_url: '' }), '');
  assert.equal(appUrlFromBuild({ text: 'see https://z.databricksapps.com now' }), '');
  assert.equal(appUrlFromBuild('see https://z.databricksapps.com now'), '');
  assert.equal(appUrlFromBuild({ app_url: 'https://y.databricksapps.com' }, 'https://f.databricksapps.com/'), 'https://f.databricksapps.com');
});
test('REQ-1389: the value timer stops on value content, not on text length', () => {
  assert.match(VALUE_READY_SEL, /data-wizard-body/);
  assert.match(VALUE_LOADING_SEL, /data-wizard-loading/);
  const src = readFileSync(new URL('../journey.mjs', import.meta.url), 'utf8');
  assert.ok(!/innerText \|\| ''\)\.trim\(\)\.length > 40/.test(src));
  assert.ok(!/databricksapps\\\.com\/\.exec\(meta\.afterBuild/.test(src));
});
