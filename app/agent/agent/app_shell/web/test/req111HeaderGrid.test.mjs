import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CSS = ['shell.css', 'mission.css'].map((f) => readFileSync(new URL(`../src/styles/${f}`, import.meta.url), 'utf8')).join('\n');
const CHROME = process.env.CHROME_BIN || '/usr/bin/google-chrome';
const TITLE = 'Passenger profiles that may belong to the same person';

const rects = (width) => {
  const dir = mkdtempSync(join(tmpdir(), 'req111-'));
  const html = `<!doctype html><meta charset="utf-8"><style>html,body{margin:0}${CSS}</style>
<div class="stage"><div class="app"><header class="top">
<div class="mark"><span class="mark-t"><b>Databricks Inspire Use Case Hub</b></span></div>
<button class="switch" data-switcher><span class="switch-t"><b>${TITLE}</b></span></button>
<div class="top-end"><div class="mode-switch" data-mode-switch><button class="mode-b">Screen</button><button class="mode-b">Genie</button></div>
<span class="top-value"></span><div data-avatar-menu><button>AA</button></div></div>
</header></div></div>
<pre id="out"></pre><script>
const r = (s) => { const b = document.querySelector(s).getBoundingClientRect(); return { l: b.left, r: b.right, m: b.top + b.height / 2 }; };
document.getElementById('out').textContent = JSON.stringify({ w: innerWidth, mark: r('.mark'), title: r('[data-switcher]'), modes: r('[data-mode-switch]'), avatar: r('[data-avatar-menu]') });
</script>`;
  const file = join(dir, 'h.html');
  writeFileSync(file, html);
  const dom = execFileSync(CHROME, ['--headless=new', '--no-sandbox', '--disable-gpu', `--window-size=${width},800`, '--dump-dom', `file://${file}`], { encoding: 'utf8', timeout: 60000 });
  return JSON.parse(/<pre id="out">([^<]*)<\/pre>/.exec(dom)[1].replace(/&quot;/g, '"'));
};

for (const width of [1280, 1440]) {
  test(`REQ-111: at ${width}px the header puts the brand left, the title centred and Genie right, on one line`, () => {
    const o = rects(width);
    assert.ok(o.mark.r <= o.title.l, 'brand ends before the title starts');
    assert.ok(o.title.r <= o.modes.l, 'title ends before the Genie buttons start');
    assert.ok(o.avatar.r <= o.w, 'the avatar fits');
    assert.ok(Math.abs((o.title.l + o.title.r) / 2 - o.w / 2) <= 24, `title centre ${(o.title.l + o.title.r) / 2} vs ${o.w / 2}`);
    assert.ok(o.modes.l > o.w / 2, 'Genie sits in the right half');
    assert.ok(Math.abs(o.mark.m - o.title.m) < 8 && Math.abs(o.title.m - o.modes.m) < 8, 'one line');
  });
}
