// C46 D5 (T-593-D5-01): no slide is under half covered by its shapes (the walk sums every shape's width x height over the slide area), for a sparse run too.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';

const uc = { No: 'N01-U01', Name: 'Recover delinquent accounts', usecase: 'Recover delinquent accounts', 'Business Domain': 'Lending', Subdomain: 'Collections', type: 'Risk', 'Analytics Technique': 'Forecasting',
  Statement: 'Teams cannot see late accounts early enough.', Solution: 'A model scores accounts daily.', 'Business Value': 'Collectors act sooner.', Quality: 'Low', 'Quality Score': 2, 'Inspire Score': 4 };
const slideCover = async (args) => {
  const zip = await JSZip.loadAsync(await buildAgentPptx(args));
  const pres = await zip.file('ppt/presentation.xml').async('string');
  const [, W, H] = pres.match(/<p:sldSz cx="(\d+)" cy="(\d+)"/).map(Number);
  const out = [];
  for (const f of Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))) {
    const xml = await zip.file(f).async('string');
    const cov = [...xml.matchAll(/<(?:a|p):ext cx="(\d+)" cy="(\d+)"/g)].reduce((s, m) => s + m[1] * m[2], 0) / (W * H);
    out.push([f, cov]);
  }
  return out;
};
for (const n of [1, 2, 3]) test(`a ${n} use case run has no slide under half covered`, async () => {
  const low = (await slideCover({ businessName: 'Acme', useCases: Array.from({ length: n }, (_, i) => ({ ...uc, No: `N01-U0${i + 1}`, Name: `${uc.Name} ${i}`, usecase: `${uc.Name} ${i}` })), values: {}, summary: ['Acme lends.'], foundations: [], language: 'English', date: '2026-11-26' })).filter(([, c]) => c < 0.5);
  assert.deepEqual(low, []);
});
