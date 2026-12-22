// REQ-076: the exported Excel has a column for every strategy level (pillar, goal, objective, ...), with the values filled.
// Must-keep: the real buildXlsx. Must-fail: a temp copy of xlsxDoc.js whose goalsByLevel returns no levels (removed after the test).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { defaultDocOptions } from '../src/lib/docgen/docOptions.js';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { buildXlsx as realBuild } from '../src/lib/docgen/xlsxDoc.js';

const require = createRequire(import.meta.url);
const readXlsx = require('read-excel-file/node');
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'lib', 'docgen');
const UC = { id: 'U1', name: 'Predict churn', domain: 'Sales', score: 0.8, 'Strategy Alignment': JSON.stringify([{ id: 'S1', path: 'Pillar A > Goal B > Objective C > Initiative D', evidence: 'e' }]) };

async function useCasesRows(buildXlsx) {
  const model = buildDocModel({ businessName: 'A', useCases: [UC], values: {}, options: defaultDocOptions('English') });
  const sheets = await readXlsx(Buffer.from(await (await buildXlsx(model, ['id', 'name'], null, [UC])).arrayBuffer()));
  return sheets.find((s) => s.sheet === 'Use cases').data;
}
const hasEveryLevel = (rows) => ['Pillar A', 'Goal B', 'Objective C', 'Initiative D'].every((v, d) => rows[0][2 + d] && rows[1][2 + d] === v);

test('REQ-076 must-keep: a four-level strategy path gives four filled level columns', async () => {
  const rows = await useCasesRows(realBuild);
  assert.deepEqual(rows[0].slice(2), ['Strategy level 1', 'Strategy level 2', 'Strategy level 3', 'Strategy level 4']);
  assert.ok(hasEveryLevel(rows));
});

test('REQ-076 must-fail: a planted copy that drops the levels is caught by the same check', async () => {
  const src = fs.readFileSync(path.join(DIR, 'xlsxDoc.js'), 'utf8');
  const marker = 'const goalsByLevel = (uc) => {';
  assert.ok(src.includes(marker));
  const tmp = path.join(DIR, 'xlsxDoc.req076tmp.js');
  fs.writeFileSync(tmp, src.replace(marker, `${marker}\n  return [];`));
  try {
    const planted = await import(pathToFileURL(tmp).href);
    assert.ok(!hasEveryLevel(await useCasesRows(planted.buildXlsx)), 'the planted copy must fail the level check');
  } finally { fs.rmSync(tmp, { force: true }); }
});
