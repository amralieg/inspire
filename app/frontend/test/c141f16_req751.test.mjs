import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildDocx } from '../src/lib/docgen/docxDoc.js';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { defaultDocOptions } from '../src/lib/docgen/docOptions.js';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { ARGS, flat } from './c27x_fixture.mjs';

test('REQ-751: the technical section opens with an architecture flow of the Databricks steps in order', async () => {
  const journey = [{ step: 'Emit', databricks_feature: 'Auto Loader', tables: ['main.s.sales'] }, { step: 'Model', databricks_feature: 'Lakeflow', tables: [] }, { step: 'Decide', databricks_feature: 'Databricks Apps', tables: [] }];
  const useCases = ARGS.useCases.map((u, i) => (i === 0 ? { ...u, 'Data Journey': journey } : u));
  const mj = buildDocModel({ ...ARGS, useCases, options: defaultDocOptions('English') });
  const z = await JSZip.loadAsync(await buildDocx(mj, resolveTheme('original', 'databricks', '', 'light'), { chartPng: async () => new Uint8Array() }));
  const t = flat((await z.file('word/document.xml').async('string')).replace(/<\/w:t>/g, ' </w:t>'));
  assert.match(t, /Auto Loader\s*→\s*Lakeflow\s*→\s*Databricks Apps/);
});
