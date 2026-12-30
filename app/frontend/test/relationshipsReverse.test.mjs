import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeSuggestions, removeLink, restoredRelationshipList, sameLink } from '../src/lib/tableRelationships.js';

// REQ-394: A.col -> B.col and B.col -> A.col are one join. A link is the same link in either direction.
const ORDERS_CUSTOMER = { from: { table: 'main.s.orders', column: 'customer_id' }, to: { table: 'main.s.customers', column: 'customer_id' }, source: 'person' };
const CUSTOMERS_CUSTOMER = { from: { table: 'main.s.customers', column: 'customer_id' }, to: { table: 'main.s.orders', column: 'customer_id' }, source: 'person' };
const ORDERS_AMOUNT = { from: { table: 'main.s.orders', column: 'amount' }, to: { table: 'main.s.customers', column: 'customer_id' }, source: 'person' };

test('a link and its reverse are the same link (REQ-394)', () => {
  assert.equal(sameLink(ORDERS_CUSTOMER, CUSTOMERS_CUSTOMER), true, 'the reverse is a duplicate');
  assert.equal(sameLink(ORDERS_CUSTOMER, { ...ORDERS_CUSTOMER }), true, 'an exact duplicate is a duplicate');
});

test('two links that join different columns are not the same link (REQ-394 must-exclude)', () => {
  assert.equal(sameLink(ORDERS_CUSTOMER, ORDERS_AMOUNT), false);
  const sameTableOtherColumn = { ...CUSTOMERS_CUSTOMER, to: { table: 'main.s.orders', column: 'amount' } };
  assert.equal(sameLink(ORDERS_CUSTOMER, sameTableOtherColumn), false, 'the same tables with other columns is a new join');
});

test('a saved profile with both directions restores one link, the first kept (REQ-394)', () => {
  const saved = [ORDERS_CUSTOMER, CUSTOMERS_CUSTOMER, ORDERS_AMOUNT].map(({ from, to, source }) => ({ from, to, source }));
  assert.deepEqual(restoredRelationshipList(saved), [
    { from: ORDERS_CUSTOMER.from, to: ORDERS_CUSTOMER.to, source: 'person' },
    { from: ORDERS_AMOUNT.from, to: ORDERS_AMOUNT.to, source: 'person' },
  ]);
});

test('a restored list drops entries that are not links and keeps a valid list as it is (REQ-394)', () => {
  assert.deepEqual(restoredRelationshipList(null), []);
  assert.deepEqual(restoredRelationshipList([{ from: { table: 'main.s.orders' }, to: ORDERS_CUSTOMER.to, source: 'person' }]), []);
  assert.deepEqual(restoredRelationshipList([ORDERS_CUSTOMER]), [{ from: ORDERS_CUSTOMER.from, to: ORDERS_CUSTOMER.to, source: 'person' }]);
});

import * as T382 from '../src/lib/tableRelationships.js';
test('REQ-382: tables with the same name show their schema, others stay short', () => {
  const links = [{ from: { table: 'c.s1.orders', column: 'id' }, to: { table: 'c.s2.orders', column: 'id' } }, { from: { table: 'c.s1.items', column: 'o' }, to: { table: 'c.s1.orders', column: 'id' } }];
  const clashes = T382.linkClashes(links);
  assert.equal(T382.linkLabel(links[0].from, clashes), 's1.orders.id');
  assert.equal(T382.linkLabel(links[0].to, clashes), 's2.orders.id');
  assert.equal(T382.linkLabel(links[1].from, clashes), 'items.o');
  assert.equal(T382.linkLabel(links[1].from), 'items.o');
});

test('a suggestion that is the reverse of a link already listed is not added a second time (REQ-394)', () => {
  const merged = mergeSuggestions([ORDERS_CUSTOMER], [{ ...CUSTOMERS_CUSTOMER, source: 'name_match' }, ORDERS_AMOUNT]);
  assert.equal(merged.length, 2, 'the reverse suggestion is a duplicate, the other column pair is new');
  assert.deepEqual(merged[0], ORDERS_CUSTOMER, 'the first link keeps its place and direction');
});

test('removing a link by its reverse removes the one listed link (REQ-394)', () => {
  assert.deepEqual(removeLink([ORDERS_CUSTOMER, ORDERS_AMOUNT], CUSTOMERS_CUSTOMER), [ORDERS_AMOUNT]);
});

import * as T376 from '../src/lib/tableRelationships.js';
test('REQ-376: one click adds a link without resetting the others, and a link taken out comes back', () => {
  const a = { from: { table: 't.a', column: 'id' }, to: { table: 't.b', column: 'id' }, source: 'person' };
  const c = { from: { table: 't.a', column: 'k' }, to: { table: 't.c', column: 'k' }, source: 'person' };
  const list = T376.addLink([a], c);
  assert.deepEqual(list, [a, c]);
  assert.equal(T376.addLink(list, { ...c, from: c.to, to: c.from }), list);
  assert.deepEqual(T376.addLink([{ ...a, removed: true }], a), [a]);
});
test('REQ-376: the dialog saves a link taken out when it is added back, and saves nothing for a link already listed', () => {
  const a = { from: { table: 't.a', column: 'id' }, to: { table: 't.b', column: 'id' }, source: 'person' };
  const removed = [{ ...a, removed: true }];
  assert.deepEqual(T376.linksToSave(removed, [a]), [a]);
  assert.equal(T376.linksToSave([a], [{ ...a, from: a.to, to: a.from }]), null);
  assert.deepEqual(T376.linksToSave([a], [{ from: { table: 't.a', column: 'k' }, to: { table: 't.c', column: 'k' } }]).length, 2);
});
