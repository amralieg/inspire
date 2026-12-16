// REQ-800 walk800g: the review walk picks the use case of a row's own Calculate value button (the banner link above the list is not a row), and the 3000 ms bar is fixed.
import test from 'node:test'; import assert from 'node:assert/strict';
import { expectOn, closeBrowser } from './dryRun.mjs'; import { calcRowTitles, REVIEW_BAR_MS } from '../reviewlib.mjs';
const cb = (l) => `<input type="checkbox" aria-label="${l}">`;
const list = (rows) => `<div><p>20 not yet calculated <button>Calculate value</button></p>${cb('Select all')}${rows}</div>`;
const row = (t, calc) => `<div>${cb('Select ' + t)}<span>${t}</span><button>Build MVP</button>${calc ? '<button>+ Calculate value</button>' : '<button>Edit value</button>'}</div>`;
const spec = { expect: (page) => calcRowTitles(page) };
test.after(closeBrowser);
test('REQ-800: the banner Calculate value link is skipped, each row button gives its own title', async () => {
  assert.deepEqual(await expectOn(spec, list(row('Alpha', false) + row('Beta', true) + row('Gamma', true))), ['Beta', 'Gamma']);
});
test('REQ-800: no row offers Calculate value gives no title (never "all")', async () => {
  assert.deepEqual(await expectOn(spec, list(row('Alpha', false))), []);
});
test('REQ-800: the review bar is 3000 ms', () => { assert.equal(REVIEW_BAR_MS, 3000); });
