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

// C47-CUJ-B-BUG-15 (b244): the PPTX and the PDF are built from the agent model, which read the translated prose as the route returned it ("$200K").
const proseOf = (language) => {
  const ids = docOf(language).useCases.slice(0, 3).map((u) => u.id);
  const t = { 'summary|0': 'Gains of $200K and $42.6M a year, plus $2.1M later.' };
  for (const id of ids) { t[`${id}|story`] = 'It returns $200K in year one and $42.6M in three years.'; t[`${id}|statement`] = 'Saves $90K and $16.8M.'; t[`${id}|solution`] = 'Worth $4.7M or $103.2K.'; }
  return t;
};
for (const language of ['Arabic', 'French', 'Japanese']) {
  test(`${language}: the agent PDF and the agent deck print translated prose money in the document language`, async () => {
    const args = { ...agentArgs(language), translated: proseOf(language) };
    const found = {};
    const pdf = leaks(agentPdfSvgs(args).join(' '), language); if (pdf.length) found.pdf = pdf;
    const pptx = leaks(await zipText(await buildAgentPptx(args), /^ppt\/slides\/slide\d+\.xml$/), language); if (pptx.length) found.pptx = pptx;
    assert.deepEqual(found, {});
  });
}
test('control: the same prose in English keeps its notation (the test can see it)', async () => {
  const args = { ...agentArgs('English'), translated: proseOf('English') };
  assert.ok(leaks(agentPdfSvgs(args).join(' ') + await zipText(await buildAgentPptx(args), /^ppt\/slides\/slide\d+\.xml$/), 'English').length > 0);
});
