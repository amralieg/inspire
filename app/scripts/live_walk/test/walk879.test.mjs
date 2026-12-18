import test from 'node:test'; import assert from 'node:assert/strict';
import { spec, judge } from '../walk879.mjs';
const ok = { status: 403, error: "You can't read 1 source table; ask the owner for SELECT: c.s.t" };
test('REQ-879: 403 with the owner wording passes', () => assert.deepEqual(judge(ok), []));
test('REQ-879: the 409 missing answer fails (nonexistent table is not this case)', () => assert.ok(judge({ status: 409, error: 'the preview cannot run because these source tables are missing or not readable' }).length >= 2));
test('REQ-879: 403 without the wording fails', () => assert.ok(judge({ status: 403, error: 'forbidden' }).length === 1));
test('REQ-879: no run with a use case fails', () => assert.ok(judge({ none: true }).length === 1));
test('REQ-879: the table is a required argument, not hard-coded', () => { assert.deepEqual(spec.needs, ['unreadable']); assert.ok(!/walk879_no_catalog/.test(String(spec.steps))); });
