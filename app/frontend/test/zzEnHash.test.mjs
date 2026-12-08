import test from 'node:test';
import crypto from 'node:crypto';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { defaultDocOptions } from '../src/lib/docgen/docOptions.js';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { briefPagesSvg, infographicSvg } from '../src/lib/docgen/docSvg.js';
import { agentPdfSvgs } from '../src/lib/docgen/agentPdf.js';
import { buildPptx } from '../src/lib/docgen/pptxDoc.js';
import { UCS, mkValues, SUMMARY } from './req526c_fixture.mjs';
test('ENHASH', async () => {
  const m = buildDocModel({ businessName: 'Acme', useCases: UCS, values: mkValues(), options: { ...defaultDocOptions('English'), blocks: ['use_case_story','value_story','value_projection','inspire_score','data_used','disclaimer'] }, summary: SUMMARY });
  const out = [];
  for (const id of ['original','editorial_ink','bold','consulting']) for (const mode of ['light','dark']) { const th = resolveTheme(id,'databricks','',mode); out.push(briefPagesSvg(m, th).join('|') + infographicSvg(m, th)); }
  out.push(agentPdfSvgs({ businessName: 'Acme', useCases: UCS, values: mkValues(), summary: SUMMARY, foundations: [], language: 'English', date: '2026-12-08' }).join('|'));
  console.log('ENHASH', out.map((s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 10)).join(' '));
});
