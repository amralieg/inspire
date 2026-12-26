// c52 b98 (INS-AMR-21): regression tests, named by ledger id, for bugs the coverage map listed with no test naming them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { pickedScope } from '../src/lib/catalogList.js';
import { ownSchemaFallbackNote } from '../src/lib/implementWizard.js';
import { offerShown, sendAccessRequest, statementsOf } from '../src/lib/accessRequest.js';

const KINDS = JSON.parse(readFileSync(fileURLToPath(new URL('../../agent/agent/app_shell/kinds.json', import.meta.url)), 'utf8'));

test('REQ-051: entity matching offers Merge and Keep separate, never the fraud words', () => {
  for (const id of ['entity_matching', 'entity_matching_ai']) {
    const labels = KINDS.kinds.find((k) => k.id === id).choices.map((c) => c.label);
    assert.ok(labels.includes('Merge') && labels.includes('Keep separate'), `${id}: ${labels}`);
    assert.deepEqual(labels.filter((l) => /^(Block|Investigate|Not a ring)$/.test(l)), [], `${id} offers fraud words`);
  }
});

test('REQ-051: no text of an entity-matching kind (question, labels, alerts, undo) uses the fraud words', () => {
  for (const id of ['entity_matching', 'entity_matching_ai']) {
    const { choices, ...rest } = KINDS.kinds.find((k) => k.id === id);
    const text = JSON.stringify({ ...rest, choices: choices.map((c) => [c.label, c.help, c.description]) });
    assert.doesNotMatch(text, /\b(?:Block|Investigate|Not a ring|fraud ring)\b/i, `${id} uses a fraud word`);
    assert.ok(rest.undo_label, `${id} names its undo`);
  }
});

test('REQ-140: a picked table is the whole scope: its schema and catalog chips never widen it to the schema', () => {
  const one = pickedScope(['main'], ['main.s'], ['main.s.orders']);
  assert.deepEqual(one.entries, ['main.s.orders']);
  assert.deepEqual([one.catalogs, one.schemas], [[], []]);
  assert.deepEqual(pickedScope(['main'], ['main.s'], []).entries, ['main.s'], 'a schema with no table picked under it is read whole');
});

test('REQ-C47-CUJ-C-F10: the own-schema note says the person lacks CREATE SCHEMA ("you", not the App) and names the go/inspire database schema', () => {
  const note = ownSchemaFallbackNote('main');
  assert.match(note, /^You cannot create schemas in main/);
  assert.match(note, /go\/inspire database schema/);
  assert.doesNotMatch(note, /GRANT|\bthe App\b/);
});

test('REQ-AUD-05: Request Access calls the App request route with the dialog statements, and with no destination the statements stay for copy-paste', async () => {
  const statements = ['GRANT SELECT ON TABLE `main`.`s`.`orders` TO `signed-in@example.com`;'];
  const calls = [];
  const real = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url, method: init.method, body: JSON.parse(init.body) });
    return new Response(JSON.stringify({ sent: true, destinations: ['owner@example.com'] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  try {
    assert.equal((await sendAccessRequest(statements)).sent, true);
  } finally {
    globalThis.fetch = real;
  }
  assert.deepEqual(calls.map((c) => [c.url, c.method, c.body.statements]), [['/api/access-request', 'POST', statements]]);
  assert.equal(offerShown({ offered: false, reason: 'no destination' }), false, 'no button without a destination');
  assert.deepEqual(statementsOf([{ statements }]), statements, 'the GRANT text is still there to copy');
});
