import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite, expectOn, closeBrowser } from './dryRun.mjs'; import { spec, decide, surfacesOf } from '../walk634.mjs'; import { args } from '../walklib.mjs';
const text = '<h1>Signals to decide</h1><p>Open the next record, review the figures, and decide what to do with each item in the list below today.</p>';
const rows = '<ul><li>a</li><li>b</li><li>c</li><li>d</li></ul>';
const good = `${text}${rows}<a href="#x">Work</a>`;
dryRunSuite(test, assert, spec, good, [
  ['the page is empty', '<p>hi</p>'], ['an error text is shown', good.replace('today', 'Traceback today')], ['it shows NaN values', good.replace('the figures', 'the NaN figures')],
  ['no records or charts show', `${text}<a href="#x">Work</a>`], ['it scrolls sideways', `${good}<div style="width:3000px;height:5px"></div>`], ['nothing to click', `${text}${rows}`],
], { genapp: 'https://x' });

// Argument parsing: each surface flag selects one row, in row order; a bare flag (no URL) is ignored.
test('surfaces: --dash --genie --alert --genapp map to R03..R06 in order', () => {
  const a = args(['--genapp', 'https://g', '--alert', 'https://a', '--dash', 'https://d', '--genie', 'https://q']);
  assert.deepEqual(surfacesOf(a).map((s) => s.row), ['R03', 'R04', 'R05', 'R06']);
});
test('surfaces: a flag with no URL is not a surface', () => {
  assert.deepEqual(surfacesOf(args(['--genapp', 'https://g', '--dash'])).map((s) => s.row), ['R06']);
});

// Pass/fail decision on canned snapshots.
const snap = (o = {}) => ({ text: 'x'.repeat(200), widgets: [], tables: [], sampleBtns: 0, scrollOk: true, clickable: 1, listItems: 5, ...o });
test('dash: PASS with one non-empty widget, FAIL with none or only empty ones', () => {
  assert.deepEqual(decide('dash', snap({ widgets: [{ text: '42', chart: false }] })), []);
  assert.deepEqual(decide('dash', snap({ widgets: [{ text: '', chart: true }] })), []);
  assert.equal(decide('dash', snap({ widgets: [{ text: ' ', chart: false }] })).length, 1);
  assert.equal(decide('dash', snap()).length, 1);
});
test('genie: needs a sample question and a result table with rows', () => {
  assert.deepEqual(decide('genie', snap({ sampleBtns: 2, tables: [{ rows: 3 }] })), []);
  assert.equal(decide('genie', snap({ sampleBtns: 2, tables: [{ rows: 0 }] })).length, 1);
  assert.equal(decide('genie', snap({ tables: [{ rows: 3 }] })).length, 1);
});
test('alert: needs a query and a schedule', () => {
  assert.deepEqual(decide('alert', snap({ text: 'Query SELECT count(*) FROM t Schedule Every 1 hour' })), []);
  assert.equal(decide('alert', snap({ text: 'Schedule Every 1 hour' })).length, 1);
  assert.equal(decide('alert', snap({ text: 'SELECT a FROM t' })).length, 1);
});
test('every surface: an error text fails', () => {
  assert.ok(decide('dash', snap({ text: 'Something went wrong', widgets: [{ text: '1' }] })).length > 0);
});

// Canned DOM through expect(): the dashboard, Genie and alert fixtures.
const surf = (extra) => ({ genapp: 'http://fixture.test/g', ...extra });
const dashHtml = '<div class="widget-1">Revenue 12</div>';
const genieHtml = '<div class="sample-list"><button onclick="document.body.insertAdjacentHTML(\'beforeend\',\'<table><tr><td>h</td></tr><tr><td>1</td></tr></table>\')">Top items</button></div>';
const alertHtml = '<pre>SELECT count(*) FROM main.x.t</pre><p>Schedule: Every 1 hour</p>';
test('expect: dashboard/genie/alert fixtures pass and broken ones fail', async () => {
  test.after(closeBrowser);
  assert.deepEqual((await expectOn(spec, `${good}${dashHtml}`, surf({ dash: 'http://fixture.test/d' }))), []);
  assert.deepEqual((await expectOn(spec, `${good}${genieHtml}`, surf({ genie: 'http://fixture.test/q' }))), []);
  assert.deepEqual((await expectOn(spec, `${good}${alertHtml}`, surf({ alert: 'http://fixture.test/a' }))), []);
  assert.ok((await expectOn(spec, good, surf({ dash: 'http://fixture.test/d' }))).length > 0);
  assert.ok((await expectOn(spec, good, surf({ genie: 'http://fixture.test/q' }))).length > 0);
  assert.ok((await expectOn(spec, good, surf({ alert: 'http://fixture.test/a' }))).length > 0);
});
