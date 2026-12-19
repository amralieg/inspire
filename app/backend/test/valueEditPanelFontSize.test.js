'use strict';
// REQ-653 / T-653-edit-panel: Value wizard text is at least 14 px. The Edit value panel (ValueEditPanel, opened from the value box Edit control and measured by walk653 as
// part of the Value dialog) used text-caption (12 px) for "How did I calculate it", every calculation line and the manual fields (run 578311990090683: five 12 px text nodes).
// Must-fail on the base: any sub-14 px size class in the panel.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const SMALL = /\btext-(caption|xs|body-sm|\[(?:\d|1[0-3])px\])(?![\w-])/g;

test('T-653-edit-panel: ValueEditPanel has no text size under 14 px', () => {
  const src = fs.readFileSync(path.join(__dirname, '../../frontend/src/components/ValueEditPanel.jsx'), 'utf8');
  const hits = [...src.matchAll(SMALL)].map((m) => m[0]);
  assert.deepEqual(hits, [], `sub-14px size classes in ValueEditPanel.jsx: ${hits.join(', ')}`);
});
