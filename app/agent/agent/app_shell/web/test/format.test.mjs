import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as format from '../src/format.js';
import { addedParts, change, formatValue, plainText, storyPieces, NOT_RECORDED } from '../src/format.js';
import { appInfo } from './harness.mjs';

const SHELL_KPI = appInfo().pages[0].kpis[0];
const NO_EARLIER = SHELL_KPI.words.story_none;
const CASES = JSON.parse(readFileSync(new URL('./change_cases.json', import.meta.url), 'utf8'));

test('a part under a record name shows only when it adds a word that the name and the parts before it do not show', () => {
  assert.deepEqual(addedParts('zip 10001', ['2016-02-29 00:00 | own series', '10001 | 2016-02-29 00:00 | own series']),
    ['2016-02-29 00:00 | own series', '']);
  assert.deepEqual(addedParts('pickup zip 10011 to dropoff zip 10016', ['hour 08', '10011-10016 | hour 08']), ['hour 08', '']);
  assert.deepEqual(addedParts('Fleet fare revenue 2016-03-01', ['2016-03-01', 'Fleet fare revenue 2016-03-01']), ['', '']);
  assert.deepEqual(addedParts('trip at 2016-02-23 00:04 from 10005 to 10044', ['10005 to 10044', '20160223000429-1']), ['', '20160223000429-1']);
  assert.deepEqual(addedParts('Wool coat', ['Store 4', 'SKU-881']), ['Store 4', 'SKU-881']);
  assert.deepEqual(addedParts('Store 41', ['Store 4']), ['Store 4'], 'a word counts only when it matches whole');
  assert.deepEqual(addedParts('WOOL COAT', ['wool coat']), ['']);
  assert.deepEqual(addedParts('', ['North', 'north']), ['North', '']);
  assert.deepEqual(addedParts(null, [null, undefined, '', ' - ', 42]), ['', '', '', '', '42']);
  assert.deepEqual(addedParts('Café Nord', ['café nord', 'Zürich']), ['', 'Zürich']);
  assert.deepEqual(addedParts('Item 1', [['North', 'South']]), ['North · South']);
});

test('lists and objects read as text, never as JSON or [object Object]', () => {
  assert.equal(plainText(['Late delivery', 'Price rise', '', null]), 'Late delivery · Price rise');
  assert.equal(plainText({ store: 'North', units: 12 }), 'store: North · units: 12');
  assert.equal(plainText([{ reason: 'Late' }, ['a', 'b']]), 'reason: Late · a · b');
  assert.equal(plainText(null), '');
  assert.equal(plainText(0), '0');
  for (const format of ['text', 'number', 'currency', 'percent', 'date']) {
    const shown = formatValue(['North', 'South'], format);
    assert.equal(shown, 'North · South', format);
    assert.doesNotMatch(formatValue({ a: 1 }, format), /\[object Object\]|[{}[\]"]/, format);
  }
  assert.equal(formatValue([], 'text'), NOT_RECORDED);
  assert.equal(formatValue([5], 'number'), '5');
  assert.equal(formatValue('Chilled', 'number'), 'Chilled');
  assert.equal(formatValue(1234, 'number'), '1.2K');
});

const KPIS = [{ id: 'total_loss', format: 'currency', good: 'down' }, { id: 'orders', format: 'integer' }, { id: 'share', format: 'percent', good: 'neutral' }]
  .map((k) => ({ ...k, words: SHELL_KPI.words }));
const sentence = (story, data) => storyPieces(story, KPIS, data).map((p) => p.text).join('');

const tileText = (now, before, kpi) => {
  const d = format.change(now, before);
  if (d == null) return '';
  const { way, text } = format.changeParts(d, kpi.words);
  return `${kpi.marks[way]} ${text} ${kpi.vs}`;
};
const WORDS = { same: 'unchanged', from_zero: 'from 0', none: 'No earlier run to compare', story_none: 'with no earlier run to compare' };
const caseText = (c, kpi) => (c.way == null ? ''
  : `${kpi.marks[c.way]} ${c.way === 'same' ? WORDS.same : c.size == null ? WORDS.from_zero : `${c.size}%`} ${kpi.vs}`);

test('a change that is a true zero reads as unchanged in the words shell_sql holds, case for case as the dashboard counter writes it', () => {
  assert.deepEqual(SHELL_KPI.words, WORDS);
  assert.equal(caseText({ now: 100.00000001, before: 100, way: 'same' }, SHELL_KPI), '\u25a0 unchanged vs previous run');
  assert.ok(CASES.length >= 15 && CASES.some((c) => c.way === 'same') && CASES.some((c) => c.size === '<1') && CASES.some((c) => c.way == null));
  for (const c of CASES) assert.equal(tileText(c.now, c.before, SHELL_KPI), caseText(c, SHELL_KPI), JSON.stringify(c));
});

test('the story says unchanged for a change too small to show, up from 0 over a zero previous, and reads a real 0.1% change as <1%', () => {
  const pieces = (now, before) => storyPieces('{orders:change} vs the previous run', KPIS, { orders: { now, before } });
  assert.deepEqual(pieces(100.00000001, 100), [{ text: 'unchanged', strong: true, tone: '' }, { text: ' vs the previous run' }],
    'float noise is no rise, and no change is neither good nor bad');
  assert.deepEqual(pieces(99.99999999, 100)[0], { text: 'unchanged', strong: true, tone: '' });
  assert.deepEqual(pieces(5, 0)[0], { text: 'up from 0', strong: true, tone: 'good' }, 'a zero previous is an earlier run, not none');
  assert.deepEqual(pieces(-5, 0)[0], { text: 'down from 0', strong: true, tone: 'up' });
  assert.deepEqual(pieces(100.1, 100)[0], { text: 'up <1%', strong: true, tone: 'good' });
  assert.deepEqual(pieces(99.9, 100)[0], { text: 'down <1%', strong: true, tone: 'up' });
  assert.deepEqual(pieces(48, null)[0], { text: NO_EARLIER });
});

test('a story with no earlier run drops the comparison its change would have read against', () => {
  const none = { total_loss: { now: 125000 }, orders: { now: 800 } };
  assert.equal(NO_EARLIER, 'with no earlier run to compare');
  assert.ok(!('COMPARE' in format) && !('NO_EARLIER' in format), 'the words come from shell_sql through the server, never from a copy in the web');
  assert.equal(sentence('Discounts cost {total_loss} in the selected period, {total_loss:change} on the previous run.', none),
    `Discounts cost $125K in the selected period, ${NO_EARLIER}.`);
  assert.equal(sentence('The list holds {orders} orders, {orders:change} versus the prior run period.', none),
    `The list holds 800 orders, ${NO_EARLIER}.`);
  for (const lead of ['vs.', 'vs', 'over', 'against', 'compared to', 'compared with', 'relative to', 'from']) {
    assert.equal(sentence(`Loss is {total_loss:change} ${lead} last quarter; orders hold.`, none), `Loss is ${NO_EARLIER}; orders hold.`, lead);
  }
  assert.equal(sentence('Loss is {total_loss:change}, driven by online.', none), `Loss is ${NO_EARLIER}, driven by online.`);
  assert.equal(sentence('Loss is {total_loss:change} while orders reached {orders}.', none), `Loss is ${NO_EARLIER} while orders reached 800.`);
  assert.equal(sentence('Loss is {total_loss:change} on {orders} orders.', none), `Loss is ${NO_EARLIER} on 800 orders.`,
    'a comparison phrase that holds another number is kept');
  assert.equal(sentence('Loss is {total_loss:change} ongoing.', none), `Loss is ${NO_EARLIER} ongoing.`, 'only whole words start a comparison');
  assert.equal(sentence('{orders:change} vs last run', none), NO_EARLIER, 'a comparison that ends the story goes too');
  assert.equal(sentence('Loss is {total_loss:change} on the previous run, with {orders} orders.', none),
    `Loss is ${NO_EARLIER}, with 800 orders.`);
});

test('a story with an earlier run keeps the comparison and marks the change by whether it is good', () => {
  const pieces = storyPieces('Discounts cost {total_loss}, {total_loss:change} on the previous run.', KPIS,
    { total_loss: { now: 90, before: 100 } });
  assert.deepEqual(pieces, [{ text: 'Discounts cost ' }, { text: '$90', strong: true }, { text: ', ' },
    { text: 'down 10%', strong: true, tone: 'good' }, { text: ' on the previous run.' }]);
  assert.equal(storyPieces('{orders:change} vs last run', KPIS, { orders: { now: 120, before: 100 } })[0].tone, 'good', 'up is good unless the KPI says down');
  assert.equal(storyPieces('{orders:change} vs last run', KPIS, { orders: { now: 80, before: 100 } })[0].tone, 'up');
  assert.equal(storyPieces('{share:change} vs last run', KPIS, { share: { now: 120, before: 100 } })[0].tone, '', 'a neutral KPI has no tone');
  assert.equal(sentence('Unknown {missing} and {missing:change} stay as written.', {}), 'Unknown {missing} and {missing:change} stay as written.');
  assert.deepEqual(storyPieces('', KPIS, {}), []);
  assert.deepEqual(storyPieces(null, KPIS, {}), []);
});

test('a previous value of 0 is a change from 0, and only a missing previous value means no earlier run', () => {
  assert.equal(change(5, 0), Infinity);
  assert.equal(change(-5, 0), -Infinity);
  assert.equal(change(0, 0), 0);
  assert.equal(change(5, null), null);
  assert.equal(change(null, 4), null);
  const story = 'The list holds {orders} orders, {orders:change} on the previous run.';
  assert.equal(sentence(story, { orders: { now: 800, before: 0 } }), 'The list holds 800 orders, up from 0 on the previous run.');
  assert.equal(sentence(story, { orders: { now: 800, before: null } }), `The list holds 800 orders, ${NO_EARLIER}.`);
  assert.equal(sentence(story, { orders: { now: null, before: 4 } }), '',
    'a missing value now leaves the story out rather than reading Not recorded as a number');
});

test('a table shows identifiers as written and counts in full, never as 10K or 1.2K', () => {
  const { cellText, isKeyColumn } = format;
  for (const name of ['PICKUP_ZIP', 'dropoff_zip', 'zipcode', 'customer_id', 'customerId', 'o_orderkey', 'store_code', 'fiscal_year', 'POSTAL_CODE', 'sku']) {
    assert.equal(isKeyColumn(name, 'INT'), true, name);
  }
  for (const name of ['TRIP_COUNT', 'fare_amount', 'paid', 'valid_rows', 'monkeys_seen', 'trip_date']) {
    assert.equal(isKeyColumn(name, 'BIGINT'), false, name);
  }
  assert.equal(isKeyColumn('order_date', 'DATE'), false, 'a date column is a date, not a key');
  assert.equal(cellText(10001, { name: 'PICKUP_ZIP', type: 'INT' }), '10001');
  assert.equal(cellText(2024, { name: 'fiscal_year', type: 'INT' }), '2024');
  assert.equal(cellText('9007199254740993', { name: 'event_id', type: 'BIGINT' }), '9007199254740993');
  assert.equal(cellText(1227, { name: 'TRIP_COUNT', type: 'BIGINT' }), '1,227');
  assert.equal(cellText(1012, { name: 'TRIP_COUNT', type: 'BIGINT' }), '1,012');
  assert.equal(cellText(1234567.891, { name: 'fare_value', type: 'DOUBLE' }), '1,234,568');
  assert.equal(cellText('9007199254740993', { name: 'rows', type: 'BIGINT' }), '9,007,199,254,740,993');
  assert.equal(cellText(1227, { column: 'trips', format: 'number' }), '1,227', 'a table number column shows the full count');
  assert.equal(cellText(10001, { column: 'zip', format: 'number' }), '10001', 'a key column is never grouped or compacted');
  assert.equal(cellText('2024', { column: 'label', format: 'text' }), '2024', 'a text column stays as written');
  assert.equal(cellText(1500, { column: 'spend', format: 'currency', currency: 'USD' }), format.formatValue(1500, 'currency', 'USD'));
  assert.equal(cellText(null, { name: 'TRIP_COUNT' }), NOT_RECORDED);
  assert.equal(format.formatValue(12000), '12K', 'the compact form stays for KPI tiles');
});

test('D-C50-07: map pin coordinates are locations, so a table keeps their precision while amounts stay whole', () => {
  const { cellText, isCoordinateColumn } = format;
  for (const name of ['lat', 'lon', 'lng', 'latitude', 'LONGITUDE', 'pickup_lat', 'dropoffLongitude', 'site_lng']) {
    assert.equal(isCoordinateColumn(name), true, name);
  }
  for (const name of ['fare_amount', 'platform', 'relation', 'long_wait_hours', 'latency_ms']) assert.equal(isCoordinateColumn(name), false, name);
  assert.equal(cellText(25.2048, { name: 'latitude', type: 'DOUBLE' }), '25.2048');
  assert.equal(cellText(55.2708, { column: 'longitude', format: 'number' }), '55.2708');
  assert.equal(cellText('-33.8688', { name: 'pickup_lat', type: 'DECIMAL(9,4)' }), '-33.8688');
  assert.equal(cellText(1234567.891, { name: 'fare_value', type: 'DOUBLE' }), '1,234,568', 'amounts still round (REQ-821)');
});

test('neighbouring axis ticks never share a label, and a whole tick keeps no decimals', () => {
  const labels = (ticks, fmt, currency) => ticks.map((v) => format.axisValue(v, fmt, currency));
  assert.deepEqual(labels([0, 250, 500, 750, 1000, 1250, 1500, 1750, 2000]),
    ['0', '250', '500', '750', '1K', '1.25K', '1.5K', '1.75K', '2K']);
  assert.deepEqual(labels([1000000, 1500000, 2000000]), ['1M', '1.5M', '2M']);
  assert.deepEqual(labels([0, 0.5, 1, 1.5, 2], 'percent'), ['0%', '0.5%', '1%', '1.5%', '2%']);
  assert.deepEqual(labels([0, 1500, 3000, -1500], 'currency', 'USD'), ['$0', '$1.5K', '$3K', '-$1.5K']);
  for (const ticks of [[1000, 1200, 1400, 1600, 1800, 2000], [10000, 12500, 15000, 17500, 20000], [0, 0.25, 0.5, 0.75, 1]]) {
    assert.equal(new Set(labels(ticks)).size, ticks.length, ticks.join(', '));
  }
});

test('a story whose numbers did not load is not shown, and a first run says it has no earlier run to compare once', () => {
  const story = 'Discounts cost {total_loss} in the selected period; {orders} orders are marked act now, {orders:change} on the previous run, putting '
    + '{share} at stake, {share:change} on the previous run.';
  assert.deepEqual(storyPieces(story, KPIS, {}), [], 'no numbers loaded');
  assert.deepEqual(storyPieces(story, KPIS, { total_loss: { now: 5 }, orders: { now: null }, share: { now: 2 } }), [], 'one number did not load');
  assert.deepEqual(storyPieces(story, KPIS, undefined), []);
  const first = sentence(story, { total_loss: { now: 125000 }, orders: { now: 800 }, share: { now: 4 } });
  assert.equal(first, `Discounts cost $125K in the selected period; 800 orders are marked act now, ${NO_EARLIER}, putting 4% at stake.`);
  assert.equal(sentence(story, { total_loss: { now: 125000 }, orders: { now: 800, before: 400 }, share: { now: 4 } }),
    `Discounts cost $125K in the selected period; 800 orders are marked act now, up 100% on the previous run, putting 4% at stake, ${NO_EARLIER}.`);
  assert.equal(sentence('Loss reached {total_loss}.', { total_loss: { now: 0 } }), 'Loss reached $0.', 'a zero is a number that loaded');
  assert.equal(sentence('No numbers here.', {}), 'No numbers here.');
});
