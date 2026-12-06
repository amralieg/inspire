// REQ-806 W02 SE-2: hostile model output (HTML, script, markdown link tricks, formulas, XML breakers) in the generated documents and the feed renderers.
import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ReactMarkdown from 'react-markdown';
import JSZip from 'jszip';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { defaultDocOptions, EXCEL_COLUMNS } from '../src/lib/docgen/docOptions.js';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { DESIGNS } from '../src/lib/docgen/designs/model.js';
import { briefPagesSvg, infographicSvg, esc } from '../src/lib/docgen/docSvg.js';
import { buildPptx } from '../src/lib/docgen/pptxDoc.js';
import { buildDocx } from '../src/lib/docgen/docxDoc.js';
import { buildXlsx } from '../src/lib/docgen/xlsxDoc.js';

const EVIL = [
  '<script>alert(1)</script>', '<img src=x onerror=alert(1)>', '"><svg onload=alert(1)>', '</a:t></a:r><evil/>', ']]><evil/>',
  '<foreignObject><iframe src="http://evil.example/x"></iframe></foreignObject>', '<image href="http://evil.example/p.png"/>',
  '[click](javascript:alert(1))', '![beacon](http://evil.example/p.png)', '=HYPERLINK("http://evil.example","x")', '@SUM(1+1)*cmd|calc!A0', '‮rtl\u0000ctl',
];
const HOSTILE = EVIL.join(' ');
const ALL_BLOCKS = ['use_case_story', 'value_story', 'value_projection', 'inspire_score', 'data_used', 'disclaimer'];
const UC = {
  No: 'UC-W02-1', Name: HOSTILE, Statement: HOSTILE, Solution: HOSTILE, 'Business Value': HOSTILE, Sponsor: HOSTILE, Beneficiary: HOSTILE, 'Analytics Technique': HOSTILE,
  type: 'Risk', 'Business Priority Alignment': HOSTILE, 'Strategic Goals Alignment': HOSTILE, 'Tables Involved': 'a.b.c', 'High Level Design': HOSTILE,
  KPIs: [{ name: HOSTILE, unit: '%', direction: 'down' }], 'Expected Key Results': [{ statement: HOSTILE }], 'Measures of Success': [HOSTILE],
  'Financial Benefits': [HOSTILE], 'Non-Financial Benefits': [HOSTILE], domain: HOSTILE, 'Inspire Score': 8.2,
};
const VALUE = { amount: 1000, currency: 'USD', status: 'calculated', verb: 'CUT COST', story: HOSTILE, yearly: [1, 2, 3].map((year) => ({ year, low: 10 * year, likely: 20 * year, high: 30 * year })) };
const model = () => buildDocModel({ businessName: HOSTILE, useCases: [UC], values: { 'UC-W02-1': VALUE }, options: { ...defaultDocOptions('English'), blocks: ALL_BLOCKS } });
const themeOf = (id) => ({ ...resolveTheme('executive', 'databricks', '', 'light'), design: id, tokens: DESIGNS[id].themes.light, fonts: DESIGNS[id].fonts });

// Escaped text has no raw < or >, so every <...> in the output is a real tag: none may be a payload element, event handler, script link or remote reference.
const LIVE = /^<(?:script|img|iframe|foreignObject|image|evil)\b|\son\w+\s*=|(?:href|src)\s*=\s*["']?\s*(?:javascript:|https?:)|<!\[CDATA\[/i;
function assertInert(text, where) {
  for (const tag of text.match(/<[^>]*>/g) || []) assert.doesNotMatch(tag.replace(/xmlns(?::\w+)?="[^"]*"/g, '').replace(/^<\?xml.*/, ''), LIVE, `${where}: payload became markup`);
}

test('SE-2: the escape helper turns every markup character of a payload into text (must-exclude)', () => {
  const out = esc(HOSTILE);
  assert.doesNotMatch(out, /[<>"']/);
  assert.equal(esc(null), '');
});

test('SE-2: classic and every design of the brief pages and infographic keep hostile text as text', () => {
  const m = model();
  const themes = [resolveTheme('executive', 'databricks', '', 'light'), ...Object.keys(DESIGNS).map(themeOf)];
  for (const theme of themes) {
    for (const svg of briefPagesSvg(m, theme)) assertInert(svg, `brief ${theme.design || 'classic'}`);
    assertInert(infographicSvg(m, theme), `infographic ${theme.design || 'classic'}`);
  }
});

async function xmlParts(bytes, re) {
  const zip = await JSZip.loadAsync(bytes);
  const out = [];
  for (const name of Object.keys(zip.files).filter((n) => re.test(n))) out.push([name, await zip.file(name).async('string')]);
  return out;
}

test('SE-2: PowerPoint, Word and Excel parts hold the payload as escaped text, well formed, with no formula cells', async () => {
  const m = model();
  const theme = resolveTheme('executive', 'databricks', '', 'light');
  const files = [
    ...(await xmlParts(await buildPptx(m, theme), /\.xml$/)).map(([n, x]) => [`pptx ${n}`, x]),
    ...(await xmlParts(new Uint8Array(await (await buildDocx(m, theme)).arrayBuffer?.() ?? await buildDocx(m, theme)), /\.xml$/)).map(([n, x]) => [`docx ${n}`, x]),
    ...(await xmlParts(new Uint8Array(await (await buildXlsx(m, EXCEL_COLUMNS.map((c) => c.id))).arrayBuffer()), /\.xml$/)).map(([n, x]) => [`xlsx ${n}`, x]),
  ];
  assert.ok(files.length > 10);
  for (const [name, xml] of files) {
    assertInert(xml, name);
    assert.ok(!/<f[ >]/.test(xml) || !name.includes('sheet'), `${name}: formula cell`);
    assert.ok(!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(xml), `${name}: control character in XML (Office refuses the file)`);
  }
});

test('SE-2: the feed renderer shows markdown tricks as plain text: no script, image, link or remote fetch (must-exclude)', () => {
  const html = renderToStaticMarkup(React.createElement(ReactMarkdown, { allowedElements: ['p', 'strong', 'em', 'code', 'ul', 'ol', 'li'], unwrapDisallowed: true }, `${HOSTILE}\n\n**ok**`));
  assertInert(html, 'feed');
  assert.doesNotMatch(html, /<(?:a|img)\b/i);
  assert.match(html, /<strong>ok<\/strong>/);
});

test('SE-2: the file preview markdown config drops images and neutralises javascript: links (must-exclude)', () => {
  const html = renderToStaticMarkup(React.createElement(ReactMarkdown, { disallowedElements: ['img'], unwrapDisallowed: true }, `${HOSTILE}\n\n[good](https://example.com/a)`));
  assertInert(html.replace(/<a href="https:\/\/example\.com\/a">/, ''), 'preview');
  assert.doesNotMatch(html, /<img\b/i);
  assert.match(html, /href="https:\/\/example\.com\/a"/);
});
