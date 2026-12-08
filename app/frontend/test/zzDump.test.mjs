import test from 'node:test';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { briefPagesSvg, infographicSvg } from '../src/lib/docgen/docSvg.js';
import { model } from './req526c_fixture.mjs';
const snap = JSON.parse(fs.readFileSync(new URL('./req526d_base.snapshot.json', import.meta.url), 'utf8'));
const h = (s) => crypto.createHash('sha256').update(s).digest('hex');
test('dump', () => {
  const out = {}; const diffs = [];
  for (const id of ['original', 'editorial_ink', 'bold', 'consulting']) for (const mode of ['light', 'dark']) for (const rtl of [false, true]) {
    const m = model({ language: rtl ? 'Arabic' : 'English' }); const th = resolveTheme(id, 'databricks', '', mode);
    const p = briefPagesSvg(m, th); const k = `${id}|${mode}|${rtl ? 'rtl' : 'ltr'}`; const s = snap[k] || {};
    const now = { info: h(infographicSvg(m, th)), p1: h(p[0]), p2: h(p[1]), rest: p.slice(2).map(h) };
    out[k] = now;
    diffs.push(`${k} info:${s.info === now.info} p1:${s.p1 === now.p1} p2:${s.p2 === now.p2} rest:${JSON.stringify(s.rest) === JSON.stringify(now.rest)}`);
    if (!rtl && id === 'original' && mode === 'light') console.log('TEXTS', JSON.stringify([...infographicSvg(m, th).matchAll(/>([^<>]{12,})</g)].map((x) => x[1])).slice(0, 3000));
  }
  console.log('HASHES ' + JSON.stringify(out));
  console.log('DIFFS\n' + diffs.join('\n'));
});
