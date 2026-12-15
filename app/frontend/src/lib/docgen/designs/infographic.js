// C29 (REQ-571, REQ-574): the per use case infographic. One of the 12 approved concepts (infog/concepts.js) draws the use case's story in
// landscape (16:9) or portrait (A4), each orientation laid out on its own. The concept is the user's choice when one is given (user input wins),
// else the AI pick's, else the local picker's (infographicPick.js). `content` is a validated pick; every field it leaves out comes from the use case.
import { SCENARIOS, SCENARIO_IDS } from '../../../../../backend/lib/infographicPick.mjs';
import { rtlSvg } from './core.js';
import { P, TINT } from './infog/shapes.js';
import { drawConcept, SIZE } from './infog/concepts.js';
import { contentFor } from './infog/content.js';
import { fallbackPick } from './infographicPick.js';
import { useCaseUrl } from '../../brand.js';
import { storyPage } from './infog/useCase.js';

export { SCENARIO_IDS };
export const DIMS = { landscape: { W: SIZE.landscape.w, H: SIZE.landscape.h }, portrait: { W: SIZE.portrait.w, H: SIZE.portrait.h } };

// The infographic of one use case: { svg, scenario, width, height }.
export function renderInfographic(useCase, { orientation = 'landscape', scenario = '', content = null, theme = null, logo = '', rtl = false, labels = null, value = null, appUrl = '', sessionId = '', business = '', date = '' } = {}) {
  const row = useCase && typeof useCase === 'object' ? useCase : {};
  const orient = orientation === 'portrait' ? 'portrait' : 'landscape';
  const dark = theme?.mode === 'dark'; const keep0 = { ...P }; const keepT = { ...TINT }; // T-DOC-03: Dark paints the page and the neutral inks from the theme (the color roles stay)
  if (dark) Object.assign(P, { ink: theme.ink, body: theme.ink, grey: theme.muted, panel: theme.surface, panel2: theme.surface, white: theme.surface });
  if (dark) for (const k of Object.keys(TINT)) TINT[k] = '#' + [1, 3, 5].map((i) => Math.round(parseInt(theme.surface.slice(i, i + 2), 16) * 0.8 + parseInt(k.slice(i, i + 2), 16) * 0.2).toString(16).padStart(2, '0')).join('');
  try { const r = drawOne(); return dark ? { ...r, svg: r.svg.replace(/(<rect width="\d+" height="\d+" fill=")#FBF9F6"/, `$1${theme.bg}"`) } : r; } finally { Object.assign(P, keep0); Object.assign(TINT, keepT); }
  function drawOne() {
  if (scenario === 'story') { const accent = theme?.accents?.[0] || ''; const s = storyPage(row, { orientation: orient, accent: /^#[0-9a-f]{6}$/i.test(accent) ? accent : '', value, appUrl, sessionId, business, date }); return { svg: s.svg, scenario: 'story', width: s.width, height: s.height }; }
  const pick = content && typeof content === 'object' ? content : null;
  const want = SCENARIO_IDS.includes(scenario) ? scenario : pick && SCENARIO_IDS.includes(pick.scenario) ? pick.scenario : fallbackPick(row).scenario;
  let id = want;
  const accent = theme && Array.isArray(theme.accents) && /^#[0-9a-f]{6}$/i.test(theme.accents[0] || '') ? theme.accents[0] : '';
  const keep = P.lava;
  let svg;
  // A concept whose every label drops draws no picture (never bare icons); the page then takes the next concept that keeps a label:
  // the one the row's own words pick, then the concepts that carry the most text, then the rest.
  try {
    if (accent) P.lava = accent;
    const tried = new Set();
    for (const x of [want, fallbackPick(row).scenario, 'beforeafter', 'isometric', 'pictogram', ...SCENARIO_IDS]) {
      if (tried.has(x)) continue; tried.add(x);
      const s = drawConcept(x, contentFor(row, x, x === want ? pick : null), orient, { logo: logo || '', labels, url: useCaseUrl(appUrl, sessionId, row.No) });
      if (!svg) { svg = s; id = x; }
      if (!drawConcept.empty) { svg = s; id = x; break; }
    }
  } finally { P.lava = keep; }
  // The root has direction="rtl", which already swaps what start and end mean, so the anchors rtlSvg flipped go back: a text stays upright and ends where the mirrored page needs it.
  if (rtl) svg = rtlSvg(svg).replace(/(<text transform="translate\([-\d.]+ 0\) scale\(-1 1\)"[^>]*?text-anchor=")(start|end)(")/g, (_, a1, an, a3) => a1 + (an === 'start' ? 'end' : 'start') + a3);
  return { svg, scenario: id, width: DIMS[orient].W, height: DIMS[orient].H };
  }
}
export const infographicFor = (useCase, o = {}) => renderInfographic(useCase, o).svg;

// ---------- the examples the dialog shows: each concept drawn by the same library from one neutral sample ----------
const SAMPLE = {
  No: '', Name: 'From signals to action', 'Analytics Technique': 'Sample', 'Decision Cadence': 'Weekly', Beneficiary: 'The planning team',
  Statement: '1,200 items wait 9.5 hours at one step and 40% of the value sits in a few of them. The total fell $0.30M: volume took $0.18M, price $0.08M and mix $0.04M.',
  Solution: 'Sample: a model learns the pattern, scores every item and ranks the best moves.',
  'Business Value': 'Value kept by acting first. At stake: $1.2M a year.',
  serving_summary: 'A ranked list on screen: the next moves, with the reasons.',
};
const THUMB = { landscape: 'width="240" height="135"', portrait: 'width="120" height="170"' };
// Perf (REQ-806): the thumbnails are drawn when a style's thumbnail is first read, not when the list is built (the list is built as the page's module loads,
// and drawing 2 x 12 sample pictures there delayed the first paint of every page that imports the dialog).
export function infographicStyles(theme = null) {
  const thumb = (id, o) => renderInfographic(SAMPLE, { orientation: o, scenario: id, theme }).svg.replace(/width="\d+" height="\d+"/, THUMB[o]);
  return SCENARIOS.map((s) => {
    let thumbnails = null;
    const drawn = () => thumbnails || (thumbnails = { landscape: thumb(s.id, 'landscape'), portrait: thumb(s.id, 'portrait') });
    return { id: s.id, name: s.name, description: s.when, orientations: ['landscape', 'portrait'], get thumbnails() { return drawn(); } };
  });
}
