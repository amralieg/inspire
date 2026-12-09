// C52-I41 (b75 finding, REQ-503): the agent deck scales its Value by year chart from the NUMBER, not from the localised text,
// so a ja or ar deck (万, Arabic-Indic digits) draws the same bars as the en deck.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';
import { UCS, mkValues, SUMMARY } from './req526c_fixture.mjs';

const yearly = [{ year: 1, low: 5e5, likely: 1.2e6, high: 2e6 }, { year: 2, low: 9e6, likely: 23e6, high: 30e6 }, { year: 3, low: 1e6, likely: 2e6, high: 3e6 }];
const values = Object.fromEntries(Object.entries(mkValues()).map(([k, v]) => [k, { ...v, yearly }]));
const chartsOf = async (language) => {
  const z = await JSZip.loadAsync(await buildAgentPptx({ businessName: 'Acme Bakes', useCases: UCS, values, summary: SUMMARY, foundations: [], language, date: '2026-12-08' }));
  const names = Object.keys(z.files).filter((n) => /ppt\/charts\/chart\d+\.xml$/.test(n)).sort();
  const xml = await Promise.all(names.map((n) => z.file(n).async('string')));
  return xml.map((x) => [...x.matchAll(/<c:v>([^<]*)<\/c:v>/g)].map((m) => m[1]).filter((v) => /^[\d.]+$/.test(v)).sort().join(',') + '|' + (/<c:max val="([^"]*)"/.exec(x) || [])[1]);
};

for (const language of ['Japanese', 'Arabic', 'French']) {
  test(`${language}: the agent deck chart bars and axis equal the English deck's`, async () => {
    const en = await chartsOf('English');
    assert.ok(en.length > 0 && en.some((c) => c.includes('1.2,2,23')), en[0]);
    assert.deepEqual(await chartsOf(language), en);
  });
}
