// REQ-330: walkask330 compares the served index-*.js with the built asset; a missing --hash or a different asset is a failure.
import test from 'node:test'; import assert from 'node:assert/strict';
import { checkHash } from '../walk330Checks.mjs';
const html = '<script src="/assets/index-AbC123.js"></script>';
test('served asset equals the built asset', () => assert.deepEqual(checkHash(html, 'index-AbC123.js').failures, []));
test('a different served asset fails', () => assert.equal(checkHash(html, 'index-Zzz.js').failures.length, 1));
test('no --hash is a failure, not a pass', () => assert.equal(checkHash(html, undefined).failures.length, 1));
