// RC11J-W3-01 (T-TXT-02): the page shows column names in plain words, same rule as the documents (plainCamel).
import test from 'node:test';
import assert from 'node:assert/strict';
import { sidePanelTextOf, cardTitlesOfUseCase } from '../src/lib/useCaseFields.js';
import { factsLine } from '../src/lib/valueScope.js';

test('the side panel text turns camelCase column names into plain words', () => {
  const t = sidePanelTextOf({ Statement: 'Compare unitPrice with totalPrice per cardNumber.', Solution: 'Group by dateTime.', 'Business Value': 'Spot a bad unitPrice.' });
  assert.equal(t.statement, 'Compare unit price with total price per card number.');
  assert.equal(t.solution, 'Group by date time.');
  assert.equal(t.businessValue, 'Spot a bad unit price.');
});

// RC11K-K05-01, RC11K3-K04-01: the row and drawer subtitle and the value dialog Data step use the same plain words.
test('the use case subtitle and the value facts line show camelCase columns as plain words, never a doubled word', () => {
  const { subtitle } = cardTitlesOfUseCase({ Name: 'Decompose Revenue', description: 'Period-over-period changes in total totalPrice across the network.' });
  assert.equal(subtitle, 'Period-over-period changes in total price across the network.');
  const line = factsLine({ rows: 3333, date_column: 'dateTime', first: '2024-01-01', last: '2024-12-31' }, 'transaction');
  assert.doesNotMatch(line, /dateTime/);
  assert.doesNotMatch(line, /dated by date time/); // RC11KF-K04-01: a bare date or time column name adds nothing, so the clause is left out
  assert.match(line, /^3,333 transactions, .* 2024$/);
});

// RC11K5-K05-01: a camelCase id that ends in capitals ("franchiseID") is plain words too.
test('a camelCase column ending in capitals shows as plain words', () => {
  const t = sidePanelTextOf({ Statement: 'Rank each franchiseID by dateTime.' });
  assert.equal(t.statement, 'Rank each franchise id by date time.');
});
