import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (relative) => fs.readFileSync(new URL(`../../${relative}`, import.meta.url), 'utf8');

test('REQ-1544: the notebook text says Strategy Docs, in both copies', () => {
  for (const file of ['dbx_inspire_ai_agent.ipynb', 'agent/agent/dbx_inspire_ai_agent.ipynb']) {
    const text = read(file);
    assert.doesNotMatch(text, /Generate docs/i, file);
    assert.match(text, /Strategy Docs wizard/, file);
  }
});
