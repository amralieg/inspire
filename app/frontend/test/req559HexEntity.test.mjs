import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { slidesOf } from '../src/lib/docView.js';

const deck = async (text) => {
  const zip = new JSZip();
  zip.file('ppt/slides/slide1.xml', `<p:sld><a:p><a:r><a:t>Title</a:t></a:r></a:p><a:p><a:r><a:t>${text}</a:t></a:r></a:p></p:sld>`);
  return zip.generateAsync({ type: 'uint8array' });
};

test('REQ-559: View shows a slide text written with hexadecimal character references as its characters', async () => {
  const [slide] = await slidesOf(await deck('caf&#xE9; &#x1F600; &#233;'));
  assert.deepEqual(slide.lines, ['café 😀 é']);
});

test('REQ-559: an escaped ampersand before a number stays text', async () => {
  const [slide] = await slidesOf(await deck('a &amp;#233; b'));
  assert.deepEqual(slide.lines, ['a &#233; b']);
});
