// REQ-C47-CUJ-B-BUG-09 (B16 dark tier badge contrast) is covered here.
// C47-CUJ-B-BUG-09 (REQ-815): every tier badge (Invest, Plan, Explore, Investigate) has text contrast of at least 4.5:1 (WCAG AA, small text) in the light and the dark theme.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { TIERS } from '../../../shared/useCaseTier.mjs';
import { TIER_FG_TOKENS } from '../../src/lib/tierBadgeColor.js';
import { tierColors } from '../../src/lib/docgen/designs/ucCharts.js';

const CSS = fs.readFileSync(new URL('../../src/index.css', import.meta.url), 'utf8');
const SRC = fs.readFileSync(new URL('../../src/components/TierBadge.jsx', import.meta.url), 'utf8');
const rootBlock = (start) => { const i = CSS.indexOf(start); return CSS.slice(i, CSS.indexOf('\n}', i)); };
const tokens = (text) => Object.fromEntries([...text.matchAll(/(--t-[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const light = tokens(CSS.slice(CSS.indexOf('--t-surface: #FFFFFF') - 40, CSS.indexOf('\n.dark {') > 0 ? CSS.indexOf('/* ═══ Dark theme') : undefined));
const dark = { ...light, ...tokens(rootBlock('/* ═══ Dark theme ═══ */')) };
const rgb = (v) => { const m = /^#([0-9a-f]{6})$/i.exec(v); assert.ok(m, `a plain hex colour, got ${v}`); return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)); };
const lum = (c) => { const [r, g, b] = c.map((x) => { const s = x / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

test('C47-CUJ-B-BUG-09: the badge takes its text colour from a theme token, not the chart palette', () => {
  assert.match(SRC, /TIER_FG_TOKENS/);
  assert.doesNotMatch(SRC, /tierColors/);
  assert.equal(TIER_FG_TOKENS.length, TIERS.length);
});

for (const [name, T] of [['light', light], ['dark', dark]]) {
  test(`every tier badge reads at 4.5:1 or more in the ${name} theme`, () => {
    const page = rgb(T['--t-surface']);
    TIERS.forEach((tier, i) => {
      const fg = rgb(/tierColors\(\)/.test(SRC) ? tierColors()[i] : T[TIER_FG_TOKENS[i]]); // the colour the badge source really uses
      const bg = page.map((p, k) => Math.round(p * 0.9 + fg[k] * 0.1)); // the badge fill is 10% of its text colour over the surface
      const r = ratio(fg, bg);
      assert.ok(r >= 4.5, `${tier} in ${name}: ${r.toFixed(2)}:1`);
    });
  });
}
