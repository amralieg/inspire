import test from 'node:test'; import assert from 'node:assert/strict';
import { judgeHeads } from '../genieheads.mjs';
// REQ-053: the header row read from the answer table (.msg-t table thead th) is judged here.
test('REQ-053: plain-word headers pass', () => assert.deepEqual(judgeHeads(['Customer', 'Match score', 'Priority', 'Status']), []));
test('REQ-053: no header found is red (must fail)', () => assert.equal(judgeHeads([]).length, 1));
test('REQ-053: SQL alias header is red', () => assert.equal(judgeHeads(['Customer', 'SUM_VALUE']).length, 1));
