// C40 wrval: T-653-01 every value-wizard question heading reads at least 16px (text-base), none at text-sm.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
for (const f of ['value/StepMacro.jsx', 'value/StepAdjustments.jsx', 'valueWizard/StepFactors.jsx']) {
  test(`T-653-01: ${f} headings are not text-sm`, () => {
    const src = readFileSync(path.join(root, 'src/components', f), 'utf8');
    const hs = src.match(/<h3 [^>]*>/g) || [];
    assert.ok(hs.length > 0);
    for (const h of hs) assert.doesNotMatch(h, /text-sm\b/, h);
  });
}

// T-653-02: no text in the value dialog (edit panel, wizard, drivers, split, how-note) is under 14px. The aria-hidden chart axis ticks in MacroChart are the only exception.
const SMALL = /\btext-(caption|xs)\b|\btext-\[(9|10|11|12|13)px\]/;
for (const f of ['ValueEditPanel.jsx', 'ValueHow.jsx', 'ValueDrivers.jsx', 'ValueSplit.jsx', 'ValueDisclaimer.jsx', 'ValueCheckNote.jsx', 'ValueInfo.jsx', 'ValueHistory.jsx']) {
  test(`T-653-02: ${f} has no text under 14px`, () => {
    const src = readFileSync(path.join(root, 'src/components', f), 'utf8');
    const bad = src.split('\n').filter((l) => SMALL.test(l));
    assert.deepEqual(bad.map((l) => l.trim().slice(0, 80)), []);
  });
}
