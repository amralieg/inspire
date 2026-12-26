import test from 'node:test'; import assert from 'node:assert/strict';
import { downloadRunVerdict, appInfoVerdict, barVerdict, runIdIn, toRow } from '../wcovVerdicts.mjs';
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
