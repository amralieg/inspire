// REQ-569: a document built from an old session (Nx-Ux rows) prints AIx-UCx and never Nx-Ux.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { buildAgentModel } from '../src/lib/docgen/agentModel.js';
import { displayId, sameUseCaseId } from '../../shared/useCaseId.mjs';

const row = (no, name) => ({ No: no, id: no, Name: name, Statement: `${name} statement`, Solution: 'Solve it', 'Business Domain': 'Ops', Tables: 'a.b.c' });
const ROWS = [row('N01-U02', 'Plan the week'), row('N02-U01', 'Cut the waste')];
const OLD = /\bN\d+-U\d+\b/;

test('the doc model prints AI01-UC02 for an N01-U02 row and keeps its value', () => {
  const m = buildDocModel({ businessName: 'Acme', useCases: ROWS, values: { 'N01-U02': { amount: 1000, currency: 'USD', status: 'estimated' } }, options: {} });
  assert.deepEqual(m.useCases.map((u) => u.id), ['AI01-UC02', 'AI02-UC01']);
  assert.equal(m.useCases[0].value.amount, 1000);
  assert.doesNotMatch(JSON.stringify(m), OLD);
});

test('the agent document model never carries an old id', () => {
  const a = buildAgentModel({ businessName: 'Acme', useCases: ROWS, values: {}, language: 'English' });
  assert.doesNotMatch(JSON.stringify(a.ranked), OLD);
  assert.ok(a.ranked.some((v) => v.id === 'AI01-UC02'));
});

test('the helper reads both forms the same way', () => {
  assert.equal(displayId('N01-U02'), 'AI01-UC02');
  assert.equal(sameUseCaseId('AI01-UC02', 'N01-U02'), true);
});

// REQ-811: a run's ids are AIxxxUCyyy (run number, use case number in the run); every document model prints them as they are.
test('REQ-811: AI001UC025 and AI1000UC001 ids pass through the doc and agent models unchanged, beside an old row', () => {
  const rows = [row('AI001UC025', 'Plan the week'), row('AI1000UC001', 'Cut the waste'), row('N01-U02', 'Old row')];
  const m = buildDocModel({ businessName: 'Acme', useCases: rows, values: {}, options: {} });
  assert.deepEqual(m.useCases.map((u) => u.id).sort(), ['AI001UC025', 'AI01-UC02', 'AI1000UC001']);
  const a = buildAgentModel({ businessName: 'Acme', useCases: rows, values: {}, language: 'English' });
  for (const id of ['AI001UC025', 'AI1000UC001']) assert.ok(a.ranked.some((v) => v.id === id), `${id} is in the agent model`);
  assert.doesNotMatch(JSON.stringify([m, a.ranked]), OLD);
});
