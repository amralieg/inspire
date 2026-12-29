import test from 'node:test';
import assert from 'node:assert/strict';
import { devWarningLines, looksDev } from '../src/lib/devNames.js';

test('REQ-585 ruling 8: a person-picked dev-looking catalog or schema gets a warning line and is never filtered out of the picks', () => {
  const picks = [{ kind: 'catalog', name: 'sales_dev' }, { kind: 'schema', name: 'finance_prod' }, { kind: 'schema', name: 'qa_scratch' }];
  const lines = devWarningLines(picks);
  assert.equal(lines.length, 2);
  assert.match(lines[0], /sales_dev looks like a dev catalog/);
  assert.match(lines[1], /qa_scratch looks like a dev schema/);
  assert.equal(picks.length, 3);
});

test('REQ-585 ruling 8: whole-word dev check, so device and latest are not dev', () => {
  assert.equal(looksDev('device'), false);
  assert.equal(looksDev('latest'), false);
  assert.equal(looksDev('sales_dev2'), true);
  assert.deepEqual(devWarningLines([{ kind: 'catalog', name: 'device' }]), []);
});
