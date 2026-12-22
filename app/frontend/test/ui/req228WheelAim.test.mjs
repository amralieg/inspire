import test from 'node:test';
import assert from 'node:assert/strict';
import { wheelToTop } from './wheelScroll.mjs';

// REQ-228: a wheel gate that failed only under load because the pointer was no longer over the region. The helper must re-read the hit
// test before every wheel step and aim again. This fake page throws the pointer off the region after every step (a layout move under
// load), and a wheel only moves the region while the pointer is over it.
globalThis.requestAnimationFrame ??= (cb) => setTimeout(() => cb(performance.now()), 16);
globalThis.window ??= { innerWidth: 1280, innerHeight: 800 };
let over = false;
globalThis.document ??= { scrollingElement: null, elementFromPoint: () => (over ? current : null) };
globalThis.getComputedStyle ??= () => ({ overflowY: 'auto' });
let current = null;

function world(top) {
  const el = {
    scrollTop: top,
    getBoundingClientRect: () => ({ top: 0, bottom: 600, left: 0, right: 800 }),
    contains: (n) => n === el,
  };
  current = el;
  over = false;
  const region = { evaluate: async (fn, arg) => fn(el, arg) };
  const page = {
    mouse: {
      move: async () => { over = true; },
      wheel: async (_dx, dy) => {
        if (over) el.scrollTop = Math.max(0, el.scrollTop + dy);
        over = false;
      },
    },
    evaluate: async () => {},
  };
  return { el, page, region };
}

// The planted bug: the helper before REQ-228, which wheels without checking that the pointer is over the region.
async function wheelToTopWithoutAiming(page, region) {
  for (let i = 0; i < 40; i += 1) {
    if ((await region.evaluate((el) => el.scrollTop)) === 0) break;
    await page.mouse.wheel(0, -1000);
  }
}

test('must-fail: a helper that never re-aims leaves the region unmoved when the pointer is thrown off after each step', async () => {
  const { el, page, region } = world(5000);
  await wheelToTopWithoutAiming(page, region);
  assert.equal(el.scrollTop, 5000, 'the planted helper is stuck: this is the failure REQ-228 describes');
});

test('must-keep: the real wheelToTop re-aims before each step and reaches the top', async () => {
  const { el, page, region } = world(5000);
  await wheelToTop(page, region, 'REQ-228 region');
  assert.equal(el.scrollTop, 0);
});
