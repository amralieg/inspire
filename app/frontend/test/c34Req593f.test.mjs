// REQ-593f (Amr 30 Nov: "add one slide for business value disclaimer, and in pdf make is visible"). Fails on f29591031.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { ARGS, flat } from './c27x_fixture.mjs';

const require = createRequire(import.meta.url);
const disclaimer = require('../../backend/lib/valueDisclaimer.json');

test('the value section page of the PDF shows the business-value disclaimer', () => {
  const pages = agentPdfPages(ARGS).filter((p) => /data-section="value"/.test(p.svg));
  assert.ok(pages.length, 'a value section page');
  assert.ok(pages.some((p) => flat(p.svg).includes(flat(disclaimer.full))), 'value page carries the disclaimer full text');
});
