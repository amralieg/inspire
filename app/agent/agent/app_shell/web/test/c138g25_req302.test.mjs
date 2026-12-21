// REQ-302 (c138g25): the record panel title is the use case action plus the record identifier, a goal line follows it, and Explain renders in place.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { actionPhrase, goalLine, recordHeading } from '../src/records.js';

const RECORDS = readFileSync(new URL('../src/Records.jsx', import.meta.url), 'utf8');

test('the title is an action for the record and the goal quotes the question and the record (must-fail and must-keep)', () => {
  const title = recordHeading(actionPhrase('Review Risky Card Payments'), 'card 71b5bbb38b');
  assert.equal(title, 'Review risky card payment for card 71b5bbb38b');
  assert.equal(recordHeading(actionPhrase(''), 'card 71b5bbb38b'), 'card 71b5bbb38b', 'no use case name: the record name stands alone');
  assert.equal(goalLine('Which cards to hold?', 'card 71b5bbb38b'), 'Your job is to answer: Which cards to hold?, now look at this record: card 71b5bbb38b');
  assert.equal(goalLine('', 'card 71b5bbb38b'), '', 'no question, no invented goal');
});

test('the panel shows the heading as its title and name, then the goal line, built from the use case (must-fail and must-keep)', () => {
  assert.match(RECORDS, /const heading = recordHeading\(actionPhrase\(useCase\?\.title\), title\);/);
  assert.match(RECORDS, /const goal = goalLine\(useCase\?\.question, title\);/);
  assert.match(RECORDS, /aria-label=\{row \? heading : 'Record'\}/);
  const h = RECORDS.indexOf('<h2>{heading}</h2>');
  const g = RECORDS.indexOf('{goal && <p className="goal" data-goal>{goal}</p>}');
  assert.ok(h > 0 && g > h && g - h < 200, 'the goal line sits right under the title');
});

test('Explain from the panel fills the Why block in place (must-keep)', () => {
  assert.match(RECORDS, /\{ inPlace: true \}/);
  assert.match(RECORDS, /<ExplainedAnswer explained=\{explained\} \/>/);
});
