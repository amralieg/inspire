import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
const read = (rel) => fs.readFileSync(path.join(src, rel), 'utf8');
const WORDS = (code) => (code.match(/>\s*([A-Za-z][^<>{}]*?)\s*</g) || []).reduce((n, t) => n + t.replace(/[<>]/g, '').trim().split(/\s+/).length, 0);

const BEFORE_REQ510 = { ChoosePage: 99, ConfigPage: 49, GenerateDataPage: 49, ImplementPage: 381, LaunchPage: 291, MonitorPage: 92, ResultsPage: 123, SetupWizard: 119 };

test('fewer words than before the declutter ask: seven of eight pages say less and the total drops by 100 or more (REQ-510)', () => {
  const now = Object.fromEntries(Object.keys(BEFORE_REQ510).map((p) => [p, WORDS(read(`pages/${p}.jsx`))]));
  for (const p of Object.keys(BEFORE_REQ510)) if (p !== 'LaunchPage') assert.ok(now[p] < BEFORE_REQ510[p], `${p} has ${now[p]} words, was ${BEFORE_REQ510[p]}`);
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  assert.ok(sum(BEFORE_REQ510) - sum(now) >= 100, `total ${sum(now)} words, was ${sum(BEFORE_REQ510)}`);
});

const EXTRAS_BEHIND_MORE = {
  ChoosePage: /<MoreMenu\b/,
  ResultsPage: /aria-controls="review-more-filters"/,
  LaunchPage: /data-wiz-more-settings/,
  MonitorPage: /menuItems/,
};

test('extras sit behind More on every page that has them (REQ-510)', () => {
  for (const [p, re] of Object.entries(EXTRAS_BEHIND_MORE)) assert.match(read(`pages/${p}.jsx`), re, `${p} has no More`);
});

test('each page has one main action: the Monitor hero holds one primary and the stop control is the only other button of the hero (REQ-510)', () => {
  const code = read('pages/MonitorPage.jsx');
  assert.equal((code.match(/let heroPrimary = null;/g) || []).length, 1);
  assert.equal((code.match(/const heroSecondary = /g) || []).length, 1);
});
