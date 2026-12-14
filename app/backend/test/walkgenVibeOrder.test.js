// REQ-800: the vibe walk must click "Add vibe" before Rebuild (Rebuild is disabled until a change is waiting).
const test = require('node:test'); const assert = require('node:assert'); const fs = require('node:fs'); const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../../scripts/live_walk/walkgen_vibe.mjs'), 'utf8');
const comp = fs.readFileSync(path.join(__dirname, '../../frontend/src/components/VibeFeatures.jsx'), 'utf8');
test('walk clicks Add vibe before Rebuild', () => {
  const add = src.indexOf("name: 'Add vibe'"); const rb = src.indexOf('await rb.click()');
  assert.ok(add > 0 && rb > add);
});
test('product keeps the Add vibe button and a Rebuild disabled until then', () => {
  assert.match(comp, /<Wand2 size=\{14\} \/> Add vibe/); assert.match(comp, /data-rebuild=""/);
});
