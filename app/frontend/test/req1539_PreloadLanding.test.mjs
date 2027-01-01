import test from 'node:test';
import assert from 'node:assert/strict';
import { preloadLanding } from '../src/lib/runPages.js';

test('REQ-1539: a page opened by its link starts loading its code at boot, beside the defaults read', () => {
  const asked = [];
  const pages = { results: () => asked.push('results'), run: () => asked.push('run') };
  preloadLanding('#/review/1798753835629620838', pages);
  preloadLanding('#/review/42/AI01-UC01', pages);
  preloadLanding('#/review', pages);
  assert.deepEqual(asked, ['results', 'results', 'results']);
  preloadLanding('#/nowhere', pages);
  preloadLanding('', pages);
  assert.equal(asked.length, 3);
});
