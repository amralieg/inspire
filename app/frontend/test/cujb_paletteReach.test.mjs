// REQ-C47-CUJ-B-BUG-06 (D05 palette and brand colour apply with Bold data style) is covered here.
// REQ-503 (C47-CUJ-B-BUG-06): every colour palette the Style and color page offers reaches the PDF pages and the deck colours, for every style and both modes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { DOC_COLORS, withDocTheme } from '../src/lib/docgen/agentModel.js';
import { DOC_STYLES, DOC_PALETTES, resolveTheme } from '../src/lib/docgen/docStyles.js';
import { ARGS, ROWS } from './c27x_fixture.mjs';

const hex = (c) => c.replace('#', '').toUpperCase();
for (const style of DOC_STYLES) for (const mode of ['light', 'dark']) for (const palette of DOC_PALETTES.filter((p) => p.id !== 'databricks')) {
  test(`C47-CUJ-B-BUG-06: ${style.id} / ${palette.id} / ${mode}: the palette colour is the document accent in the PDF and the deck`, () => {
    const theme = resolveTheme(style.id, palette.id, '', mode);
    const base = resolveTheme(style.id, 'databricks', '', mode);
    assert.notEqual(theme.accents[0].toLowerCase(), base.accents[0].toLowerCase(), 'the palette changes the lead accent');
    const lead = withDocTheme(theme, () => DOC_COLORS.teal);
    assert.equal(lead, hex(theme.accents[0]));
    assert.notEqual(lead, withDocTheme(base, () => DOC_COLORS.teal), 'the deck colours differ from the default palette');
    const pdf = (t) => agentPdfPages({ ...ARGS, useCases: ROWS.slice(0, 3), theme: t }).map((p) => p.svg).join('\n').toLowerCase();
    assert.ok(pdf(theme).includes(`#${lead.toLowerCase()}`), 'the PDF draws with the palette colour');
  });
}
