const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// REQ-658: the Use cases tab keeps the advanced filters under Advanced. Technique, Kind and Quality were each wrapped in a
// "has options" guard, so on a run whose use cases carry none of those values they vanished while MVP and Value stayed.
const src = fs.readFileSync(path.resolve(__dirname, '..', '..', 'frontend', 'src', 'pages', 'ResultsPage.jsx'), 'utf8');

test('REQ-658 Technique, Kind and Quality always render under Advanced, with no options-count guard', () => {
  for (const [label, guard] of [['Technique', 'techniques.length > 0 &&'], ['Kind', 'kindOptions.length > 0 &&'], ['Quality', 'qualities.length > 0 &&']]) {
    assert.ok(src.includes(`aria-label="${label}"`), `${label} filter exists`);
    assert.equal(src.includes(guard), false, `${label} filter is not hidden by ${guard}`);
  }
});
