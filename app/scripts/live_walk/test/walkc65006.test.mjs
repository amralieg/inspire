import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite, expectOn } from './dryRun.mjs'; import { spec } from '../walkc65006.mjs';
const svg = '/favicon.svg#bare';
const page = ({ built = '0 MVPs built', failed = '2 failed', logo = `<img alt="go/inspire" src="${svg}" width="24" height="24">`, left2 = 200 } = {}) => `${logo}
<div data-run="1"><span data-run-chip="mvps_built">${built}</span><span data-run-chip="mvps_failed">${failed}</span>${['score', 'value', 'saved'].map((k, i) => `<b data-metric="${k}" style="position:absolute;left:${100 + i * 100}px;width:80px;height:30px"></b>`).join('')}</div>
<div data-run="2"><span data-run-chip="mvps_built">3 MVPs built</span><span data-run-chip="mvps_failed">0 failed</span>${['score', 'value', 'saved'].map((k, i) => `<b data-metric="${k}" style="position:absolute;top:50px;left:${(i === 1 ? left2 : 100 + i * 100)}px;width:80px;height:30px"></b>`).join('')}</div>`;
const a = { failedrun: '1' };
// the icon-link match needs src starting with the link href: use the fixture's own href
const good = page({});
dryRunSuite(test, assert, spec, good, [
  ['the run reads 2 MVPs built', good.replace('0 MVPs built', '2 MVPs built')], ['the failed chip is missing', good.replace('2 failed', '').replace('data-run-chip="mvps_failed">', 'data-run-chip="x">')],
  ['the header mark is missing', good.replace(/<img[^>]*>/, '')], ['the header mark is not square', good.replace('width="24" height="24"', 'width="40" height="20"')],
  ['a metric column is misaligned', page({ left2: 260 })],
  ['no run has a failed build (every chip reads 0 failed)', good.replace('2 failed', '0 failed'), { failedrun: '' }],
], a);
// REQ-C65-006: the Demo row has no metric boxes by design and is not a run line.
test('a Demo row without boxes does not fail the metric grid', async () => {
  const demo = '<div data-run="demo"><span data-run-demo-badge>Demo</span></div>';
  assert.deepEqual(await expectOn(spec, demo + good, a), []);
});
// REQ-C65-006: the walk must open the Choose (Start) page; an unknown hash falls back to the landing page.
test('route opens the Start page through the App hash table', async () => {
  const { hashLink, START_PAGE } = await import('../../../frontend/src/lib/runPages.js');
  assert.equal(hashLink(spec.route({}).replace(/^\//, ''))?.page, START_PAGE);
});
