// REQ-806 T-806-04: text written by a model or a person (use case names, statements, business name) can never become markup in a document page.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { defaultDocOptions } from '../src/lib/docgen/docOptions.js';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { infographicSvg, briefPagesSvg } from '../src/lib/docgen/docSvg.js';

const raw = JSON.parse(fs.readFileSync(new URL('../../agent/demos/bakehouse/docs/Samples bakehouse-dbx_inspire.json', import.meta.url), 'utf8'));
const EVIL = '<script>alert(1)</script>"><img src=x onerror=alert(2)><svg onload=alert(3)>';
const UCS = raw.domains.flatMap((d) => d.use_cases.map((u) => ({ ...u, domain: d.domain_name }))).slice(0, 3)
  .map((u) => ({ ...u, Name: EVIL, Statement: EVIL, 'Use Case Name': EVIL, Solution: EVIL, 'Business Domain': EVIL, domain: EVIL }));
const options = { ...defaultDocOptions('English'), blocks: ['use_case_story', 'value_story', 'value_projection', 'data_used', 'inspire_score', 'disclaimer'] };
const model = buildDocModel({ businessName: EVIL, useCases: UCS, values: {}, options });
const theme = resolveTheme('original', 'databricks', '', 'light');
const BAD_TAG = /<script\b|<img\b|<iframe\b|<[^>]*[\s"']on[a-z]+\s*=|javascript:/i;

test('T-806-04: infographic svg escapes hostile text', () => {
  const svg = infographicSvg(model, theme);
  assert.ok(svg.includes('&lt;script&gt;') || !svg.includes('script'), 'the text is shown as text');
  assert.doesNotMatch(svg, BAD_TAG);
});

test('T-806-04: brief pages escape hostile text', () => {
  const pages = briefPagesSvg(model, theme);
  assert.ok(pages.length > 0);
  for (const p of pages) assert.doesNotMatch(typeof p === 'string' ? p : JSON.stringify(p).replace(/\\"/g, '"'), BAD_TAG);
});
