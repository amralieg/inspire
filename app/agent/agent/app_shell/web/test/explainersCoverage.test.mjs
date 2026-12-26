import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXPLAINERS, TEMPLATES } from '../src/explainers.js';

const KINDS = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'kinds.json'), 'utf8'));
const KIND_IDS = [...new Set(Object.values(KINDS.technique_kind))];

test('REQ-534: every technique kind in kinds.json has an explainer built on one of the shared templates', () => {
  assert.equal(KIND_IDS.length, 38);
  assert.deepEqual(KIND_IDS.filter((k) => !EXPLAINERS[k]), []);
  assert.deepEqual(KIND_IDS.filter((k) => !TEMPLATES.includes(EXPLAINERS[k].template)), []);
  assert.equal(TEMPLATES.length, 8);
});
