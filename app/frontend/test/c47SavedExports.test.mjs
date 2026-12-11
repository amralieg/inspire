import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildAgentModel } from '../src/lib/docgen/agentModel.js';
import { toDesignModel } from '../src/lib/docgen/designs/model.js';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { defaultDocOptions } from '../src/lib/docgen/docOptions.js';
import { buildUseCasesXlsx } from '../src/lib/docgen/xlsxDoc.js';

// C47-CUJ-C-F18 / REQ-594k: the consultant cost saved of one run is ONE figure on the docs (strategy PDF/PPTX infographic, Excel Summary) as on Results and Monitor.
// Fixture: 10 use cases, all with documents, 4 with a live MVP: 10 x 6 h + 4 x 80 h + 10 x 16 h = 540 h = 135000 at 250 an hour.
const rows = Array.from({ length: 10 }, (_, i) => ({ No: `N01-U${String(i + 1).padStart(2, '0')}`, Name: `Case ${i}`, usecase: `Case ${i}`, 'Business Domain': 'Sales', Subdomain: 'S',
  notebook_path: `/Workspace/d${i}.ipynb`, docs_generated_at: '2026-12-01T00:00:00Z', mvp_live: i < 4 }));
const COST = 135000;

test('C47-CUJ-C-F18: the docs model, the PDF/PPTX design model and the Excel Summary show the same consultant cost saved', async () => {
  const m = buildAgentModel({ businessName: 'Acme', useCases: rows, values: {}, summary: [], foundations: [], language: 'English', date: '2026-12-01' });
  const xlsx = await JSZip.loadAsync(new Uint8Array(await (await buildUseCasesXlsx(rows, {}, 'Acme')).arrayBuffer()));
  const sheet = await xlsx.file('xl/worksheets/sheet1.xml').async('string');
  const excel = Number(sheet.match(/<c r="B10"[^>]*>(?:<f>[^<]*<\/f>)?<v>([^<]*)<\/v>/)[1]);
  assert.deepEqual([m.value.consultant.amount, toDesignModel(buildDocModel({ businessName: 'Acme', useCases: rows, values: {}, options: defaultDocOptions('English') })).saved.amount, excel], [COST, COST, COST]);
});

// K21: a use case with a notebook but no mvp_live flag is not a live MVP; only mvp_live === true counts. 30 use cases, none flagged, no documents: 30 x 6 h + 0 MVPs + 1 doc x 16 h = 196 h = 49000.
test('K21: runConsultantSaved counts MVP hours only when mvp_live is true (a missing flag is not live)', async () => {
  const { runConsultantSaved } = await import('../src/lib/consultantSaved.js');
  const noFlag = Array.from({ length: 30 }, (_, i) => ({ Name: `Case ${i}`, notebook_path: `/Workspace/d${i}.ipynb` }));
  const prefs = { enabled: true, overrides: {} };
  const s = runConsultantSaved(noFlag, noFlag, prefs);
  assert.deepEqual([s.hours, s.amount], [196, 49000]);
  const live = runConsultantSaved(noFlag, noFlag.map((u, i) => ({ ...u, mvp_live: i < 2 })), prefs);
  assert.equal(live.hours, 196, 'rows without the flag stay not live');
  const flagged = noFlag.map((u, i) => ({ ...u, mvp_live: i < 2 }));
  assert.equal(runConsultantSaved(flagged, flagged, prefs).hours, 196 + 160);
});
