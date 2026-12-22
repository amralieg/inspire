import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const LIB = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'lib');
const REAL = path.join(LIB, 'implementWizard.js');

async function problems(mod) {
  const found = [];
  if (!/Genie Agent/.test(mod.APP_CARD.blurb)) found.push('card-silent-about-genie-agent');
  if (!/Always built/.test(mod.APP_CARD.blurb)) found.push('card-silent-about-always-built');
  const spec = mod.defaultSpecFromUseCase({ id: 'N01-U01', use_case: 'Predict churn', primary_table: 'main.s.orders' }, { warehouseId: 'wh1', inspireDatabase: 'main.inspire', sessionId: '1', owner: 'a', businessName: 'Acme' });
  if (spec.outputs.app !== true) found.push('app-not-ticked');
  if (spec.outputs.genie_space === true && !/Genie Agent/.test(mod.APP_CARD.blurb)) found.push('genie-ticked-without-reason');
  return found;
}

async function mutant(from, to) {
  const source = fs.readFileSync(REAL, 'utf8');
  assert.ok(source.includes(from));
  const copy = path.join(LIB, `.c140b19_req322_${process.pid}.js`);
  fs.writeFileSync(copy, source.replace(from, to));
  try { return await import(`${pathToFileURL(copy).href}?m=${Math.random()}`); } finally { fs.unlinkSync(copy); }
}

test('REQ-322 must-keep: the App card says in one line that the Genie Agent ticked with it is built with the App', async () => {
  assert.deepEqual(await problems(await import(pathToFileURL(REAL).href)), []);
});

test('REQ-322 must-fail: a card that says nothing about the Genie Agent while it stays ticked is caught', async () => {
  const found = await problems(await mutant(' and the Genie Agent that answers Ask. Always built.', ' that shows the decision list.'));
  assert.ok(found.includes('card-silent-about-genie-agent') && found.includes('genie-ticked-without-reason'), found.join(','));
});
