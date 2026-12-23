import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const PAGES = path.join(import.meta.dirname, '../src/pages');
const MONEY = /ConsultantSavedBox|RunBoxes|RunValueLine|RunValuePanel|AllRunsValuePanel|OverallBand/;

test('REQ-481: every page that shows a money box also renders the estimated-value disclaimer', () => {
  const missing = fs.readdirSync(PAGES).filter((f) => f.endsWith('.jsx'))
    .filter((f) => { const s = fs.readFileSync(path.join(PAGES, f), 'utf8'); return MONEY.test(s) && !/<ValueDisclaimer\b/.test(s); });
  assert.deepEqual(missing, []);
});

test('REQ-481: the Monitor page shows the disclaimer only when the effort-saved box can show', () => {
  const s = fs.readFileSync(path.join(PAGES, 'MonitorPage.jsx'), 'utf8');
  assert.match(s, /consultantPrefs\(\)\.enabled && liveUseCases\.length > 0 && <ValueDisclaimer \/>/);
});
