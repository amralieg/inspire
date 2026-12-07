// C46 D6 (T-593-D6-01): no slide holds more than 60 words as the walk counts them (python-pptx: every shape's text frame, runs joined, the slide number field included, split on whitespace).
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';

const uc = (i) => ({ No: `N0${1 + (i % 3)}-U0${1 + i}`, Name: `Recover delinquent accounts ${i}`, usecase: `Recover delinquent accounts ${i}`, 'Business Domain': ['Lending', 'Retail Banking', 'Treasury and Markets'][i % 3], Subdomain: 'Collections', type: 'Risk', 'Analytics Technique': 'Forecasting',
  Statement: 'Teams cannot see late accounts early enough, so losses grow before anyone acts.', Solution: 'A model scores accounts daily.', 'Business Value': 'Collectors act sooner.', Quality: 'High', 'Quality Score': 4, 'Inspire Score': 8 });
const unesc = (t) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const slideWords = async (args) => {
  const zip = await JSZip.loadAsync(await buildAgentPptx(args)); const out = [];
  for (const f of Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))) {
    const xml = await zip.file(f).async('string');
    const shapes = [...xml.matchAll(/<p:txBody>([\s\S]*?)<\/p:txBody>/g)].map((b) => [...b[1].matchAll(/<a:p>([\s\S]*?)<\/a:p>/g)].map((p) => [...p[1].matchAll(/<a:t>([^<]*)<\/a:t>|<a:br\/>/g)].map((t) => (t[1] === undefined ? '\n' : unesc(t[1]))).join('')).join('\n'));
    out.push([f, shapes.join(' ').split(/\s+/).filter(Boolean).length]);
  }
  return out;
};
for (const n of [1, 3, 8]) for (const [label, summary] of [['short', ['Acme lends.']], ['long', ['Acme runs retail and commercial lending across many regions, where margins move daily and risk moves faster.', 'Forecasting and pricing are the first moves, then collections and fraud follow once the data is confirmed.']]]) {
  test(`a ${n} use case run with a ${label} summary has no slide over 60 words`, async () => {
    const over = (await slideWords({ businessName: 'Acme', useCases: Array.from({ length: n }, (_, i) => uc(i)), values: {}, summary, foundations: [], language: 'English', date: '2026-11-26' })).filter(([, w]) => w > 60);
    assert.deepEqual(over, []);
  });
}
