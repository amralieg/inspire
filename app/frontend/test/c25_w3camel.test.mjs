// RC11J-W3-01 (T-TXT-02): the page shows column names in plain words, same rule as the documents (plainCamel).
import test from 'node:test';
import assert from 'node:assert/strict';
import { sidePanelTextOf } from '../src/lib/useCaseFields.js';

test('the side panel text turns camelCase column names into plain words', () => {
  const t = sidePanelTextOf({ Statement: 'Compare unitPrice with totalPrice per cardNumber.', Solution: 'Group by dateTime.', 'Business Value': 'Spot a bad unitPrice.' });
  assert.equal(t.statement, 'Compare unit price with total price per card number.');
  assert.equal(t.solution, 'Group by date time.');
  assert.equal(t.businessValue, 'Spot a bad unit price.');
});
