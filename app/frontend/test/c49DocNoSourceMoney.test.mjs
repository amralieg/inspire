// C47-CUJ-B-BUG-15 LEAK (REQ-503): a translated document prints NO money in English notation ("$200K", "USD 40", "40K"), in any renderer.
// The brief and the deck (design + agent), the Word doc, the infographic and the Excel are built in Arabic, French and Japanese from one fixture run.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { defaultDocOptions } from '../src/lib/docgen/docOptions.js';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { briefPagesSvg, infographicSvg } from '../src/lib/docgen/docSvg.js';
import { buildPptx } from '../src/lib/docgen/pptxDoc.js';
import { buildDocx } from '../src/lib/docgen/docxDoc.js';
import { buildXlsx } from '../src/lib/docgen/xlsxDoc.js';
import { agentPdfSvgs } from '../src/lib/docgen/agentPdf.js';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';
import { modelFor } from '../src/lib/generateDocs.js';
import { trackingIdOf } from '../src/lib/useCaseFields.js';
import { UCS, VALUED, mkValues, SUMMARY } from './req526c_fixture.mjs';

const PNG = new Uint8Array(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'));
const chartPng = async () => PNG;
const ENGLISH_MONEY = /[$€£]\s?\d|\bUSD\s?\d|\d+(\.\d+)?[KMB]\b/g;
const JA_FORM = /[$€£]\s?[\d.,]+\s?[万億兆]/g; // the Japanese compact form is "$4万": its own notation, not English
const plain = (s) => String(s).replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const leaks = (text, language) => [...new Set([...(language === 'Japanese' ? plain(text).replace(JA_FORM, ' ') : plain(text)).matchAll(ENGLISH_MONEY)].map((m) => m[0]))];
const zipText = async (bytes, re) => { const z = await JSZip.loadAsync(bytes); return (await Promise.all(Object.keys(z.files).filter((n) => re.test(n)).map((n) => z.file(n).async('string')))).join(' '); };
const values = Object.fromEntries(Object.entries(mkValues()).map(([k, v]) => [k, { ...v, amount: v.amount * 5 }]));
const docOf = (language) => buildDocModel({ businessName: 'Acme Bakes', useCases: UCS, values, options: { ...defaultDocOptions(language), blocks: ['use_case_story', 'value_story', 'value_projection', 'inspire_score', 'data_used', 'disclaimer'] }, summary: SUMMARY });
const agentArgs = (language) => ({ businessName: 'Acme Bakes', useCases: UCS, values, summary: SUMMARY, foundations: [], language, date: '2026-12-08' });
const themes = ['original', 'editorial_ink', 'bold', 'consulting'].map((id) => resolveTheme(id, 'databricks', '', 'light'));

test('control: English money is found by the scan (the scan is not blind)', async () => {
  const m = docOf('English');
  assert.ok(leaks(briefPagesSvg(m, themes[0]).join(' ') + infographicSvg(m, themes[3]), 'English').length > 0);
});

for (const language of ['Arabic', 'French', 'Japanese']) {
  test(`${language}: no money in English notation in the brief, infographic, deck, Word doc, Excel`, async () => {
    const m = docOf(language);
    const found = {};
    const add = (name, text) => { const l = leaks(text, language); if (l.length) found[name] = l; };
    for (const th of themes) {
      add(`brief ${th.design}`, briefPagesSvg(m, th).join(' '));
      add(`infographic ${th.design}`, infographicSvg(m, th));
      add(`deck ${th.design}`, await zipText(await buildPptx(m, th), /^ppt\/slides\/slide\d+\.xml$/));
    }
    add('deck classic', await zipText(await buildPptx(m, resolveTheme('classic', 'databricks', '', 'light')), /^ppt\/slides\/slide\d+\.xml$/));
    add('word', await zipText(await buildDocx(m, themes[0], { chartPng }), /^word\/document\.xml$/));
    const xlsx = await buildXlsx(m, ['id', 'name', 'value', 'y1', 'y2', 'y3'], null, VALUED);
    add('excel', await zipText(new Uint8Array(await xlsx.arrayBuffer()), /sharedStrings\.xml$/));
    add('agent pdf', agentPdfSvgs(agentArgs(language)).join(' '));
    add('agent deck', await zipText(await buildAgentPptx(agentArgs(language)), /^ppt\/slides\/slide\d+\.xml$/));
    assert.deepEqual(found, {});
  });
}

// BUG-15 root cause: the translate route keeps numbers as they are, so translated prose still holds "$200K"; the document must print it in the document language.
const PROSE = 'Saves $200K a year, $90K in year one, $42.6M over three years and $23M at the top.';
const translatedFor = () => { const id = trackingIdOf(UCS[0]); return { 'summary|0': PROSE, [`${id}|story`]: PROSE, [`${id}|solution`]: PROSE, [`${id}|statement`]: PROSE }; };
const proseOf = (language) => { const ids = [trackingIdOf(UCS[0])]; const m = modelFor({ businessName: 'Acme Bakes', useCases: UCS, values, options: defaultDocOptions(language), language, ids, translated: translatedFor(), summary: SUMMARY }); return [...m.summary, m.useCases[0].value?.story, m.useCases[0].solution, m.useCases[0].statement].join(' '); };
test('control: English prose keeps its English money', () => { assert.ok(leaks(proseOf('English'), 'English').length > 0); });
for (const language of ['Arabic', 'French', 'Japanese']) {
  test(`${language}: translated prose carries no money in English notation`, () => { assert.deepEqual(leaks(proseOf(language), language), []); });
}
