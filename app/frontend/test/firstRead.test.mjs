// REQ-806 (C75 fix806o): a Review opened by its link starts its results read at boot; the Review takes that answer once, never a second read.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readOnce, reviewReadQuery, startRead } from '../src/lib/firstRead.js';

const counting = () => { const asked = []; const f = (url) => { asked.push(url); return Promise.resolve({ url, n: asked.length }); }; f.asked = asked; return f; };

test('the Review takes the read started at boot once, and reads again after that or when it is old', async () => {
  const api = counting();
  const url = `/api/inspire/results?${reviewReadQuery('c.s', 'w1', '42')}`;
  assert.equal(url, '/api/inspire/results?inspire_database=c.s&warehouse_id=w1&session_id=42', 'the same query the Review sends');
  startRead(api, url, 1000);
  assert.equal((await readOnce(api, url, 2000)).n, 1, 'the started read answers the Review');
  assert.equal(api.asked.length, 1, 'no second read for the same run');
  assert.equal((await readOnce(api, url, 3000)).n, 2, 'it is used once: a later open reads again');
  startRead(api, url, 0);
  assert.equal((await readOnce(api, url, 31000)).n, 4, 'a read started more than 30 s before is not used');
  assert.equal((await readOnce(api, `/api/inspire/results?${reviewReadQuery('c.s', 'w1', '43')}`, 0)).n, 5, 'another run reads its own');
});
