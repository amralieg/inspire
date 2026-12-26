import { mkdirSync, writeFileSync } from 'node:fs';
const out = process.argv[2] || '.'; mkdirSync(out, { recursive: true });
const H = { Authorization: 'Bearer ' + process.env.WALK_TOKEN }, A = process.env.WALK_APP;
const d = await fetch(A + '/api/defaults', { headers: H });
const html = await (await fetch(A + '/', { headers: H })).text();
const assets = [...html.matchAll(/assets\/[\w.-]+\.(?:js|css)/g)].map((m) => m[0]);
const s = 'DEFAULTS ' + d.status + ' ' + (await d.text()).slice(0, 500) + '\nASSETS ' + [...new Set(assets)].join(' ');
console.log(s); writeFileSync(out + '/probe.txt', s);
