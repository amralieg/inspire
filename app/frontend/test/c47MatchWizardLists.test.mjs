// REQ-763 / REQ-766 (C47-B54): the lists behind the Match wizard step. Typed text is extracted into a numbered use case list, phrases no use case
// covers are surfaced, and an edit, a removal or an addition of a line changes the list the draft carries. Real src/lib code, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

// src/lib imports are extensionless (Vite); node needs the .js, so retry a failed relative specifier with it.
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, next) {
  try { return await next(s, c); } catch (e) { if (s.startsWith('.') && !/\\.\\w+$/.test(s)) return next(s + '.js', c); throw e; }
}`));
const { parseUseCaseText, numberUseCases, useCaseLines } = await import('../src/lib/matchReport.js');
const { notUsedPhrases } = await import('../src/lib/matchPhrases.js');

const listOf = (text) => numberUseCases(parseUseCaseText(text)).useCases;

test('every typed line becomes a numbered use case with its name and description', () => {
  assert.deepEqual(listOf('Forecast demand: Predict units\nReduce churn'), [
    { input_no: 1, name: 'Forecast demand', description: 'Predict units' },
    { input_no: 2, name: 'Reduce churn', description: '' },
  ]);
});

test('editing a line, removing a line and adding a line each change the list, and the list reads back as the same text', () => {
  const first = parseUseCaseText('A: one\nB: two\nC: three');
  const edited = useCaseLines(first).replace('B: two', 'B: two, edited');
  assert.equal(listOf(edited)[1].description, 'two, edited');
  const removed = edited.split('\n').filter((l) => !l.startsWith('A')).join('\n');
  assert.deepEqual(listOf(removed).map((u) => [u.input_no, u.name]), [[1, 'B'], [2, 'C']]);
  assert.deepEqual(listOf(`${removed}\nD`).map((u) => u.name), ['B', 'C', 'D']);
  assert.equal(useCaseLines(parseUseCaseText(removed)), removed);
});

test('a detail typed after a use case on its line is surfaced as not used yet until it is its own use case', () => {
  assert.deepEqual(notUsedPhrases('Predict late deliveries, weekly to the ops lead\nFlag repeat refunds'), ['weekly to the ops lead']);
  assert.deepEqual(notUsedPhrases('Predict late deliveries\nweekly to the ops lead\nFlag repeat refunds'), []);
});
