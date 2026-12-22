// REQ-0887: the table refusal says "You can't read N source tables; ask the owner for SELECT" (no id in the sentence).
const test = require('node:test');
const assert = require('node:assert/strict');

const WANT = (n) => `You can't read ${n} source tables; ask the owner for SELECT`;
const wordingHolds = (U) => U.runUnreadableTablesText(['main.s.a', 'main.s.b']) === WANT(2)
  && !/main\.s\./.test(U.runUnreadableTablesText(['main.s.a', 'main.s.b']));

test('REQ-0887 must-fail: a stub that keeps the older wording or names the ids is caught', () => {
  assert.equal(wordingHolds({ runUnreadableTablesText: (n) => `The App can't read ${n.length} source tables` }), false);
  assert.equal(wordingHolds({ runUnreadableTablesText: (n) => `You can't read ${n.join(', ')}; ask the owner for SELECT` }), false);
});

test('REQ-0887 must-keep: the real refusal text carries the asked wording, singular and plural', () => {
  const U = require('../lib/ucReads');
  assert.equal(wordingHolds(U), true);
  assert.equal(U.runUnreadableTablesText(['main.s.a']), "You can't read 1 source table; ask the owner for SELECT");
});
