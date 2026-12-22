import { test } from 'node:test';
import assert from 'node:assert/strict';
import { agentSuggestions } from '../src/agentView.js';

test('REQ-207: the agent chips always offer Tell me what to do, on a record and on the page', () => {
  const page = { questions: ['Which category lost the most?', 'How did the loss rate move?', 'Third?'], records: { label_title: 'Item' } };
  const onPage = agentSuggestions(page, null, 'item', []);
  assert.ok(onPage.length <= 4);
  assert.ok(onPage.includes('Tell me what to do'));
  assert.ok(agentSuggestions(page, { label: 'Item 7' }, 'item').includes('Tell me what to do'));
  assert.ok(!agentSuggestions(page, null, 'item', ['tell me what to do']).includes('Tell me what to do'));
});
