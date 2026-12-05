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
