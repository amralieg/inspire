// REQ-564 (Amr: "MAKE THE PDF colorful, exciting ... depends on the use case"): the real PDF builder gives each section its own deck colour.
import test from 'node:test';
import assert from 'node:assert/strict';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { ARGS } from './c27x_fixture.mjs';

const pages = agentPdfPages(ARGS);
const heads = pages.flatMap((p) => [...p.svg.matchAll(/data-section="([a-z-]+)" style="background:(#[0-9a-f]{6})1f;border-inline-start:6px solid (#[0-9a-f]{6})"/g)].map((m) => ({ section: m[1], tone: m[3] })));

test('REQ-564: section headers carry at least 5 different tones', () => {
  assert.ok(heads.length >= 8, `${heads.length} coloured section headers`);
  assert.ok(new Set(heads.map((h) => h.tone)).size >= 5, `${new Set(heads.map((h) => h.tone)).size} tones`);
});

test('REQ-564: the section header rule is a three-colour band and the eyebrow is a filled pill', () => {
  const all = pages.map((p) => p.svg).join('\n');
  assert.match(all, /class="rule wide" style="background:linear-gradient\(90deg, #[0-9a-f]{6} 0 45%, #[0-9a-f]{6} 45% 75%, #[0-9a-f]{6} 75% 100%\)"/);
  assert.match(all, /class="eyebrow pillb" style="background:#[0-9a-f]{6}"/);
});
