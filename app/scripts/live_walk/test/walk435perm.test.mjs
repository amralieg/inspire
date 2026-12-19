import test from 'node:test'; import assert from 'node:assert/strict';
import { STATEMENTS, problemsOf } from '../walk435perm.mjs';
// REQ-435: the permission-dialog walk fails on a dialog whose Copy gives nothing or whose statement box does not scroll.
const good = { raised: 'raised', dialog: true, copyButton: true, copied: STATEMENTS.join(';\n'), box: { overflowY: 'auto', scrollHeight: 900, clientHeight: 224, scrolledTo: 120 } };
test('good facts pass', () => assert.deepEqual(problemsOf(good), []));
test('empty clipboard fails', () => assert.ok(problemsOf({ ...good, copied: '' }).length));
test('clipboard missing a statement fails', () => assert.ok(problemsOf({ ...good, copied: STATEMENTS.slice(0, 5).join('\n') }).length));
test('box that does not scroll fails', () => assert.ok(problemsOf({ ...good, box: { overflowY: 'visible', scrollHeight: 224, clientHeight: 224, scrolledTo: 0 } }).length >= 2));
