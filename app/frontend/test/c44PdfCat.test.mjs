// C44 (REQ-563, REQ-668): the catalog PDF is cover, executive summary, then per domain a separator page and a one-page summary, then exactly one page per use case;
// no text is cut with an ellipsis and nothing runs under the page footer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { agentPdfPages, clipText } from '../src/lib/docgen/agentPdf.js';
import { ARGS, ROWS, flat } from './c27x_fixture.mjs';

const LONG = ' Likely near-term priorities include maintaining consistent product quality and freshness, optimizing daily and weekly production schedules to align with customer demand patterns, controlling ingredient and labor costs, ensuring food safety and hygiene compliance, and building or retaining a loyal customer base. Revenue volume shifts between franchises make the quarterly plan hard to hold.';
const rows = ROWS.slice(0, 3).map((r) => ({ ...r, ...Object.fromEntries(Object.entries(r).filter(([, v]) => typeof v === 'string' && v.length > 40).map(([k, v]) => [k, v + LONG + LONG])) }));
const Y = (n) => [1, 2, 3].map((k) => ({ year: k, low: n * k * 0.6, likely: n * k, high: n * k * 1.4 }));
const values = Object.fromEntries(rows.map((r, i) => [r.No, { amount: 691200 + i, yearly: Y(276500), currency: 'USD', status: 'calculated', verb: 'GROW REVENUE', story: `$691.2K a year, mostly from cross-sell revenue.${LONG}`, factors: [{ name: 'Cross-sell revenue from next-product recommendations', share: 1 }] }]));
const pages = agentPdfPages({ ...ARGS, useCases: rows, values });

test('REQ-668: the catalog is cover, executive summary, per domain a separator and a summary, one page per use case', () => {
  const kinds = pages.map((p) => p.kind);
  const domains = new Set(rows.map((r) => String(r['Business Domain'] || r.domain || '').trim())).size;
  assert.deepEqual(kinds.slice(0, 2), ['cover', 'exec'], kinds.join(','));
  assert.equal(kinds.filter((k) => k === 'exec').length, 1, 'the executive summary is one page');
  assert.equal(kinds.filter((k) => k === 'cards').length, rows.length, 'exactly one page per use case');
  assert.equal(kinds.filter((k) => k === 'domain').length, 2 * domains, 'a separator and a summary per domain');
  assert.deepEqual([...new Set(kinds)].sort(), ['cards', 'cover', 'domain', 'exec'], `no other page: ${kinds.join(',')}`);
  for (const d of new Set(pages.filter((p) => p.kind === 'domain').map((p) => p.domain))) assert.equal(pages.filter((p) => p.kind === 'domain' && p.domain === d).length, 2, `domain ${d}`);
});

test('REQ-563: no page text is cut with an ellipsis', () => {
  const bad = pages.map((p, i) => [i + 1, flat(p.svg)]).filter(([, t]) => /…|\.\.\./.test(t)).map(([i, t]) => `p${i}: ${t.match(/.{30}(…|\.\.\.)/)?.[0]}`);
  assert.equal(bad.length, 0, bad.join(' | '));
  assert.ok(!/…|\.\.\./.test(clipText('A long sentence that goes on, and on and on without any stop at all in sight', 40)), 'clipText adds no ellipsis');
  assert.equal(clipText('First one. Second sentence is much longer than the limit allows.', 30), 'First one.');
});

test('REQ-563: no use case page runs under the footer', async () => {
  const browser = await chromium.launch(); const pg = await browser.newPage({ viewport: { width: 794, height: 1123 } });
  const bad = []; let n = 0;
  try {
    for (const [i, p] of pages.entries()) {
      if (p.kind !== 'cards') continue;
      const html = p.svg.replace(/^.*?<div xmlns="http:\/\/www.w3.org\/1999\/xhtml"/s, '<div').replace(/<\/div><\/foreignObject><\/svg>$/, '</div>');
      await pg.setContent(`<body style="margin:0">${html}</body>`);
      const m = await pg.evaluate(() => ({ low: Math.max(...[...document.querySelectorAll('article.uc, article.uc *')].map((e) => e.getBoundingClientRect().bottom)), foot: document.querySelector('.ap > .ftr').getBoundingClientRect().top }));
      n += 1;
      if (m.low > m.foot - 4) bad.push(`p${i + 1} content ${Math.round(m.low)} footer ${Math.round(m.foot)}`);
    }
  } finally { await browser.close(); }
  assert.equal(n, rows.length);
  assert.equal(bad.length, 0, bad.join('; '));
});
