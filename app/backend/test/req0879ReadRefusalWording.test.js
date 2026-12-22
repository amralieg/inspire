// REQ-0879: a refusal for tables the person cannot read must not say "The App can't read" (the person's token ran the check).
const test = require('node:test');
const assert = require('node:assert/strict');
const U = require('../lib/ucReads');

test('REQ-0879 REQ-1107 must-fail case: table refusal wording is person-side and names no App reader', () => {
  const one = U.runUnreadableTablesText(['a.b.c']);
  const many = U.runUnreadableTablesText(['a.b.c', 'a.b.d', 'a.b.e']);
  assert.match(one, /^You can't read 1 source table; ask the owner for SELECT$/);
  assert.match(many, /^You can't read 3 source tables; ask the owner for SELECT$/);
  assert.doesNotMatch(one + many, /The App can't read/);
});

test('REQ-0879 must-keep case: the file refusal still names the App as the reader', () => {
  assert.match(U.runUnreadableText(['/Volumes/x/y/f.csv']), /^The App can't read /);
});
