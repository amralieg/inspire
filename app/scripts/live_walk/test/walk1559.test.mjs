import test from 'node:test'; import assert from 'node:assert/strict';
import { mkdirSync, readdirSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { dryRunSuite, expectOn } from './dryRun.mjs'; import { spec } from '../walk1559.mjs';
const out = join(tmpdir(), `walk1559-${process.pid}`); mkdirSync(join(out, 'shots'), { recursive: true });
const ico = '<svg class="lucide lucide-coins" viewBox="0 0 24 24"><rect width="24" height="24"/></svg>';
const css = '<style>body{background:#fff}.dark body{background:#111}[data-value-big-number]{color:#111}.dark [data-value-big-number]{color:#eee}</style>';
const page = (i) => `${css}<section><p data-value-big-number>${i}$1M</p>${[1, 2, 3].map(() => `<div data-value-tile>${i}tile</div>`).join('')}</section>`;
const good = page(ico);
dryRunSuite(test, assert, spec, good, [
  ['no icons are shown', page('')],
  ['the page ignores the theme', page(ico).replace('.dark body{background:#111}', '').replace('.dark [data-value-big-number]{color:#eee}', '')],
  ['there is no big number', '<p>nothing</p>'],
], { session: '1', uc: 'x', out });
test('REQ-1559: one screenshot per theme is written', async () => {
  await expectOn(spec, good, { out, viewport: 'desktop' });
  assert.deepEqual(readdirSync(join(out, 'shots')).filter((f) => /desktop_(light|dark)\.png$/.test(f)).sort(), ['REQ-1559_desktop_dark.png', 'REQ-1559_desktop_light.png']);
});
