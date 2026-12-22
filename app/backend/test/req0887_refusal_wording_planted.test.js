const test = require('node:test');
const assert = require('node:assert/strict');
const UC = require('../lib/ucReads');

const wordingOk = (text, n) => text === `You can't read ${n} source ${n === 1 ? 'table' : 'tables'}; ask the owner for SELECT`;

test('REQ-0887 planted: the old refusal wording is caught', () => {
  const old = (names) => `The App can't read ${names.length} source tables. Ask your data owner for access`;
  assert.equal(wordingOk(old(['a']), 1), false);
});

test('REQ-0887 kept: the real refusal names the count and asks the owner for SELECT', () => {
  assert.equal(wordingOk(UC.runUnreadableTablesText(['a']), 1), true);
  assert.equal(wordingOk(UC.runUnreadableTablesText(['a', 'b']), 2), true);
});
