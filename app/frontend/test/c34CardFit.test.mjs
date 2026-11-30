// RC3-W4b-04: a use case card that runs over several PDF pages closes on every page: the card's bottom border is inside the content box and
// at least 8 px above the page footer (the brief of run feedback 04 lost the border and put the last KPI against the footer).
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { ARGS, ROWS } from './c27x_fixture.mjs';

const LONG = ' Likely near-term priorities include maintaining consistent product quality and freshness, optimizing daily and weekly production schedules to align with customer demand patterns, controlling ingredient and labor costs, ensuring food safety and hygiene compliance, and building or retaining a loyal customer base.';
const LONG_KEYS = /prior|strateg|Statement|Solution|Business Value/i;
const rows = ROWS.slice(0, 6).map((r) => ({ ...r, ...Object.fromEntries(Object.keys(r).filter((k) => LONG_KEYS.test(k) && typeof r[k] === 'string').map((k) => [k, r[k] + LONG + LONG])) }));

test('RC3-W4b-04: every card part ends with its bottom border, 8 px or more above the footer', async () => {
  const pages = agentPdfPages({ ...ARGS, useCases: rows });
  const browser = await chromium.launch(); const pg = await browser.newPage({ viewport: { width: 794, height: 1123 } });
  const bad = []; let n = 0;
  try {
    for (const [i, p] of pages.entries()) {
      if (p.kind !== 'cards') continue;
      const html = p.svg.replace(/^.*?<div xmlns="http:\/\/www.w3.org\/1999\/xhtml"/s, '<div').replace(/<\/div><\/foreignObject><\/svg>$/, '</div>');
      await pg.setContent(`<body style="margin:0">${html}</body>`);
      const m = await pg.evaluate(() => ({ card: document.querySelector('article.uc').getBoundingClientRect().bottom, box: document.querySelector('.ap > .content').getBoundingClientRect().bottom, foot: document.querySelector('.ap > .ftr').getBoundingClientRect().top }));
      n += 1;
      if (m.card > m.box + 0.5 || m.card > m.foot - 8) bad.push(`p${i + 1} card ${Math.round(m.card)} box ${Math.round(m.box)} footer ${Math.round(m.foot)}`);
    }
  } finally { await browser.close(); }
  assert.ok(n >= 6, `${n} card parts measured`);
  assert.equal(bad.length, 0, bad.join('; '));
});
