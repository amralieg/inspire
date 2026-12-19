// walklib args(): "--key value", "--key=value" and bare flags all parse (a --session=ID submit left session undefined and every walk red, c104w81c1r6).
import test from 'node:test';
import assert from 'node:assert/strict';
import { args } from '../walkargs.mjs';

test('args reads --key=value like --key value', () => {
  assert.deepEqual(args(['--session=17', '--only440=1', '--uc', 'A=B']), { session: '17', only440: '1', uc: 'A=B' });
});
test('args keeps bare flags true', () => {
  assert.deepEqual(args(['--a', '--b', 'x']), { a: true, b: 'x' });
});
