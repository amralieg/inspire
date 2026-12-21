// c138g32 design consistency pass: REQ-508, REQ-512b, REQ-752-c27 pinned on the owned files (Header, UseCaseNameEditor).
// Each pin is checked twice: it must hold on the real source (must-keep) and must FAIL on a mutated copy (must-fail).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { APP_TABS } from '../src/lib/tabs.js';

const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');

// REQ-508 (Amr: "the steps at the top must represents exactly what happens"): the Header steps ARE the app tabs, numbered in order.
const headerStepsHold = (s) =>
  /APP_TABS\.map\(\(tab, i\) => \(\{ \.\.\.tab, step: i \+ 1 \}\)\)/.test(s)
  && /NAV\.map\(\(item\)/.test(s)
  && /aria-current=\{active \? 'page' : undefined\}/.test(s)
  && !APP_TABS.some((t) => s.includes(`'${t.label}'`));

test('REQ-508: the Header steps come only from APP_TABS, numbered in order, the open one marked current', () => {
  const s = src('components/Header.jsx');
  assert.ok(headerStepsHold(s), 'must-keep: Header builds its steps from APP_TABS with no hand-written label');
  assert.deepEqual(APP_TABS.map((t) => t.id), ['choose', 'monitor', 'results', 'implement', 'run']);
  const enabledKeys = [...s.matchAll(/^\s{4}(\w+): (?:true|can\w+),$/gm)].map((m) => m[1]);
  assert.deepEqual(enabledKeys, APP_TABS.map((t) => t.id), 'every step has exactly one enabled flag, in tab order');
  // must-fail: a Header with a hand-written step label is rejected
  assert.equal(headerStepsHold(s.replace('NAV.map((item)', "[{ label: 'Review' }].map((item)")), false);
  assert.equal(headerStepsHold(s + "\nconst X = 'Monitor';"), false);
});

// REQ-512b (Amr: "the use case name needs to have the edit name icon"): the pencil Edit button follows the title, only when renaming is allowed.
const renameHolds = (s) =>
  /<UseCaseRenameButton text=\{text\} rename=\{rename\} overlap \/>/.test(s)
  && /if \(!rename\.canRename \|\| rename\.editing\) return null;/.test(s)
  && /<Pencil size=\{14\}/.test(s)
  && /aria-label=\{`Rename \$\{text\}`\}/.test(s);

test('REQ-512b: the use case name has the pencil Edit button after it, hidden when renaming is not allowed or already editing', () => {
  const s = src('components/UseCaseNameEditor.jsx');
  assert.ok(renameHolds(s), 'must-keep: pencil follows the title and is gated by canRename');
  assert.match(s, /Enter[\s\S]*commit\(e\.currentTarget\.value\)/, 'Enter saves the new name');
  assert.match(s, /Escape[\s\S]*leave\(\)/, 'Escape leaves without saving');
  assert.equal(renameHolds(s.replace('!rename.canRename || ', '')), false, 'must-fail: a pencil shown without canRename is rejected');
  assert.equal(renameHolds(s.replace('<Pencil size={14}', '<span')), false, 'must-fail: a button without the pencil icon is rejected');
});

// REQ-752-c27 (Amr: "no value box" + "Score box"): the built use case header shows the score box and never a value box.
const headerBlock = (s) => s.slice(s.indexOf('<header data-pinned-name'), s.indexOf('</header>', s.indexOf('<header data-pinned-name')));
const scoreOnly = (b) => b.length > 0 && /data-score-box/.test(b) && !/data-value-box|<ValueBox|StatBox metric="value"/.test(b);

test('REQ-752-c27: the built use case header carries the go/inspire score box and no value box', () => {
  const b = headerBlock(src('pages/ImplementPage.jsx'));
  assert.ok(scoreOnly(b), 'must-keep: score box present, no value box in the header');
  assert.equal(scoreOnly(b.replace(/data-score-box/g, 'data-x')), false, 'must-fail: a header without the score box is rejected');
  assert.equal(scoreOnly(`${b}<StatBox metric="value" />`), false, 'must-fail: a header with a value box is rejected');
});
