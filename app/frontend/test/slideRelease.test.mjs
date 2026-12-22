import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSlide } from '../src/lib/slideRelease.js';

const fakeWindow = () => {
  const on = {};
  return { on, addEventListener: (t, f) => { on[t] = f; }, removeEventListener: (t) => { delete on[t]; } };
};

test('REQ-450: every slider holds its value while the pointer is down and commits on release', () => {
  const win = fakeWindow();
  const got = [];
  const slide = createSlide((v) => got.push(v), () => {}, win);
  slide.press();
  slide.move(20); slide.move(80);
  assert.deepEqual(got, []);
  win.on.pointerup();
  assert.deepEqual(got, [80]);
  slide.move(5);
  assert.deepEqual(got, [80, 5]);
});

test('REQ-450: the factor and macro sliders use the release-commit range, not a raw onChange', () => {
  for (const f of ['../src/components/valueWizard/StepFactors.jsx', '../src/components/value/StepMacro.jsx']) {
    const src = readFileSync(new URL(f, import.meta.url), 'utf8');
    assert.ok(src.includes('<ReleaseRange'), f);
    assert.ok(!src.includes('type="range"'), f);
  }
});
