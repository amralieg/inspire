// C52-I41 (BUG-15 leak, REQ-503, D-C51-16, D-C51-19): the exported deck prints the value story and the factor formulas in the document language's money notation.
// A ledger story is built in English ("$200K a year, mostly from ..."); in an ar, ja or fr deck no part of the PPTX (slides, notes, charts) keeps "$200K".
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { defaultDocOptions } from '../src/lib/docgen/docOptions.js';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { buildPptx } from '../src/lib/docgen/pptxDoc.js';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';
import { localMoneyIn, moneyText } from '../src/lib/valueWizard.js';
import { UCS, mkValues, SUMMARY } from './req526c_fixture.mjs';

const EN = /\$\s?\d[\d.,]*\s?[KMB]\b/g;
const story = '$200K a year, mostly from Waste (70%).';
const formula = '8,352 times a year × $90K of spend a year × $23M of revenue a year';
const values = Object.fromEntries(Object.entries(mkValues()).map(([k, v]) => [k, { ...v, story, factors: [{ name: 'Waste', share: 0.7, formula }, { name: 'Labour', share: 0.3, formula }] }]));
const xmlOf = async (bytes) => { const z = await JSZip.loadAsync(bytes); return (await Promise.all(Object.keys(z.files).filter((n) => /\.xml$/.test(n)).map((n) => z.file(n).async('string')))).join(' '); };

test('localMoneyIn: English stays, a translated text reads the language notation (one rounding, D-C51-19)', () => {
  assert.equal(localMoneyIn(story, 'USD', 'English'), story);
  assert.equal(localMoneyIn(story, 'USD', ''), story);
  assert.match(localMoneyIn(story, 'USD', 'Japanese'), /20万/);
  assert.equal(localMoneyIn('$200K', 'USD', 'French'), moneyText('USD', 200000, 'French'));
  assert.equal(localMoneyIn('$23M', 'USD', 'Arabic'), moneyText('USD', 23e6, 'Arabic'));
  assert.equal(localMoneyIn('$104 an hour', 'USD', 'French'), `${moneyText('USD', 104, 'French')} an hour`);
});

for (const language of ['Arabic', 'Japanese', 'French']) {
  test(`${language}: the deck keeps no English money ($200K, $90K, $23M) from the value story or formula`, async () => {
    const m = buildDocModel({ businessName: 'Acme Bakes', useCases: UCS, values, options: { ...defaultDocOptions(language), blocks: ['use_case_story', 'value_story', 'value_projection', 'inspire_score'] }, language });
    const found = {};
    const add = (name, text) => { const l = [...new Set(text.match(EN) || [])]; if (l.length) found[name] = l; };
    add('deck', await xmlOf(await buildPptx(m, resolveTheme('classic', 'databricks', '', 'light'))));
    add('design deck', await xmlOf(await buildPptx(m, resolveTheme('bold', 'databricks', '', 'light'))));
    add('agent deck', await xmlOf(await buildAgentPptx({ businessName: 'Acme Bakes', useCases: UCS, values, summary: SUMMARY, foundations: [], language, date: '2026-12-08' })));
    assert.deepEqual(found, {});
  });
}
