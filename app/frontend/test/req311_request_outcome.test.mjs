import test from 'node:test';
import assert from 'node:assert/strict';
import { requestOutcome } from '../src/lib/accessRequestText.js';

const ASKED = ['GRANT SELECT ON TABLE `main`.`s`.`orders` TO `me@example.com`;'];
const LINK = { full_name: 'main.s.orders', url: 'https://host/explore/data/main/s/orders' };

test('a request Databricks took reads as sent and names where it went', () => {
  const got = requestOutcome({ sent: { sent: true, destinations: ['owner@example.com'] }, got: {}, asked: ASKED });
  assert.equal(got.phase, 'sent');
  assert.match(got.text, /owner@example\.com/);
});

test('a refused request with a Permissions page opens that page', () => {
  const got = requestOutcome({ sent: { sent: false, reason: 'no destination' }, got: { links: [LINK] }, asked: ASKED });
  assert.equal(got.phase, 'refused');
  assert.equal(got.link.full_name, 'main.s.orders');
  assert.match(got.link.url, /activeTab=permissions/);
  assert.equal(got.advanced, null);
});

test('a refused request with no page falls back to the copy-paste block, opened', () => {
  const got = requestOutcome({ sent: null, got: { offered: false, links: [] }, asked: ASKED });
  assert.equal(got.phase, 'refused');
  assert.equal(got.link, null);
  assert.equal(got.advanced, true);
  assert.match(got.text, /Copy the permissions below and send them to your Databricks admin/);
});
