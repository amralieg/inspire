const test = require('node:test');
const assert = require('node:assert/strict');
const { maskPrivate } = require('../lib/redact');

const mask = (t) => maskPrivate(t, { label: () => 'X', known: { catalog: [], schema: [], table: [], column: [], business: [] }, hosts: [], keep: [] });

test('REQ-618: IPv6 addresses, Windows paths and dbfs URIs are stripped from a reported error', () => {
  const out = mask('at 2001:db8::1 and fe80::1 in C:\\Users\\jane\\a.txt then dbfs:/mnt/acme/x');
  assert.ok(!/db8|fe80|jane|acme/.test(out), out);
});

test('REQ-618: a clock time and plain text stay readable', () => {
  assert.equal(mask('failed at 10:12:03 in stage 2'), 'failed at 10:12:03 in stage 2');
});
