// REQ-1542 (Amr 20 Dec): interactive HTML wireframes, 3 options with the recommended one first, for the value page and the value wizard,
// shown before any build. The check reads the wireframe file and fails when an option, a screen or the recommended-first order is gone.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const FILE = path.join(__dirname, '..', '..', 'walks', 'c122', 'value_wireframes.html');
const SCREENS = ['value', 's1', 's2', 's3', 's4', 's5', 's6', 's7'];

function problems(html) {
  const out = [];
  const tabs = [...html.matchAll(/<button role="tab" data-optbtn="([A-Z])"[^>]*>([^<]*)</g)].map((m) => ({ id: m[1], label: m[2] }));
  if (tabs.map((t) => t.id).join('') !== 'ABC') out.push(`options are ${tabs.map((t) => t.id).join('') || 'none'}, not A B C`);
  if (!tabs[0] || !/recommended/i.test(tabs[0].label)) out.push('the first option is not marked recommended');
  if (tabs.slice(1).some((t) => /recommended/i.test(t.label))) out.push('a later option is marked recommended');
  for (const opt of ['A', 'B', 'C']) {
    for (const screen of SCREENS) {
      if (!new RegExp(`<section class="screen" data-opt="${opt}" data-screen="${screen}"`).test(html)) out.push(`option ${opt} has no ${screen} screen`);
    }
  }
  if (!/<script/.test(html)) out.push('not interactive: no script');
  return out;
}

test('REQ-1542 the wireframe file has three options, recommended first, each with the value page and the seven wizard steps (must-keep)', () => {
  assert.deepEqual(problems(fs.readFileSync(FILE, 'utf8')), []);
});

test('REQ-1542 a planted missing option, wrong recommended order, dropped screen or dead page is caught (must-fail)', () => {
  const html = fs.readFileSync(FILE, 'utf8');
  const cases = {
    'option C removed': html.replace(/<button role="tab" data-optbtn="C"[^>]*>[^<]*<\/button>/, ''),
    'recommended moved to B': html.replace('A (recommended)</button>', 'A</button>').replace(/>B<\/button>/, '>B (recommended)</button>'),
    'option B step 4 dropped': html.replace('data-opt="B" data-screen="s4"', 'data-opt="B" data-screen="gone"'),
    'value page of A dropped': html.replace('data-opt="A" data-screen="value"', 'data-opt="A" data-screen="gone"'),
    'script removed': html.replace(/<script/g, '<noscript'),
  };
  for (const [name, bad] of Object.entries(cases)) {
    assert.notEqual(bad, html, `${name}: the mutation changed the file`);
    assert.ok(problems(bad).length > 0, `${name} must be caught`);
  }
});
