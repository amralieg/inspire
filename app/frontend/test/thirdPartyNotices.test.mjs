// REQ-635: third-party notices ship in public and dist from a generator; fpdf2 is not a requirement.
// The shipped bundle carries the license notice of every production package it is built from (MIT, ISC and BSD
// require the copyright and permission text with every copy). Regenerate: node scripts/thirdPartyNotices.mjs .
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { NOTICES_FILE, noticeHeader, productionPackages } from '../scripts/thirdPartyNotices.mjs';

const read = (relative) => fs.readFileSync(new URL(`../${relative}`, import.meta.url), 'utf8');

test('the notices name every production package in the lockfile and dist ships the same file', () => {
  const notices = read(`public/${NOTICES_FILE}`);
  const missing = productionPackages(JSON.parse(read('package-lock.json'))).map(noticeHeader).filter((h) => !notices.includes(h));
  assert.deepEqual(missing, []);
  assert.equal(read(`dist/${NOTICES_FILE}`), notices);
});

test('REQ-635 fpdf2 is not a Python requirement', () => {
  const reqs = fs.readFileSync(new URL('../../agent/requirements.txt', import.meta.url), 'utf8');
  assert.equal(/^\s*fpdf2\b/im.test(reqs), false);
});
