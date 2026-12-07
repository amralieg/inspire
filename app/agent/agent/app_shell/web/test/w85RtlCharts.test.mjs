// REQ-806 (W85): in rtl the treemap and sankey series sides mirror through mirrorOption, and a block aligned left or right follows the reading direction.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serveDist } from './harness.mjs';
import { mirrorOption } from '../src/direction.js';

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

test('treemap and sankey series swap their sides in rtl, keep them in ltr, and leave other series alone', () => {
  const option = { series: [{ type: 'treemap', left: 8, right: 20 }, { type: 'sankey', left: 8, right: 96, label: { color: 'x' } }, { type: 'bar', left: 1, right: 2 }] };
  assert.equal(mirrorOption(option, 'ltr'), option);
  const m = mirrorOption(option, 'rtl');
  assert.deepEqual([m.series[0].left, m.series[0].right], [20, 8]);
  assert.deepEqual([m.series[1].left, m.series[1].right], [96, 8]);
  assert.equal(m.series[1].label.position, 'left', 'the sankey labels sit on the side the margin moved to');
  assert.deepEqual([m.series[2].left, m.series[2].right], [1, 2], 'a bar series is not swapped (must-keep)');
  assert.equal(option.series[0].left, 8, 'the given option is not changed');
});

const place = async (dir, align) => {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  try {
    await page.goto(served.base);
    return await page.evaluate(({ dir, align }) => {
      document.documentElement.dir = dir;
      const host = document.createElement('div');
      host.style.cssText = 'width:600px;position:absolute;top:0;left:0';
      host.innerHTML = `<div class="blk blk--w-half blk--a-${align}">x</div>`;
      document.body.append(host);
      const box = host.firstChild.getBoundingClientRect();
      const out = { left: box.left, right: box.right, align: getComputedStyle(host.firstChild).textAlign };
      host.remove();
      return out;
    }, { dir, align });
  } finally { await page.context().close(); }
};

test('a left block sits at the start and a right block at the end of the reading direction (ltr and rtl)', async () => {
  const ltrLeft = await place('ltr', 'left');
  const ltrRight = await place('ltr', 'right');
  assert.equal(ltrLeft.left, 0);
  assert.equal(ltrRight.right, 600);
  const rtlLeft = await place('rtl', 'left');
  const rtlRight = await place('rtl', 'right');
  assert.equal(rtlLeft.right, 600, 'authored left starts at the right in rtl');
  assert.equal(rtlRight.left, 0, 'authored right ends at the left in rtl');
  assert.equal(rtlLeft.align, 'start');
  assert.equal(rtlRight.align, 'end');
});
