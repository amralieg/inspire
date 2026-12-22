import test from 'node:test'; import assert from 'node:assert/strict';
import { verdictValueSql } from '../mvpValueChecks.mjs';
const title = 'Based on average value of 1,250 so 1,250 per case resolved';
test('REQ-1159: chip price equal to the SQL value passes', () => assert.equal(verdictValueSql({ title }, '1250').rag, 'PASS'));
test('REQ-1159: chip price different from the SQL value fails', () => assert.equal(verdictValueSql({ title }, '900').rag, 'FAIL'));
test('REQ-1159: no --value-sql is BLOCKED with the cause named', () => { const v = verdictValueSql({ title }, undefined); assert.equal(v.rag, 'BLOCKED'); assert.match(v.cause, /--value-sql/); });
test('REQ-1159: a tooltip that prices nothing fails', () => assert.equal(verdictValueSql({ title: 'nothing' }, '5').rag, 'FAIL'));
