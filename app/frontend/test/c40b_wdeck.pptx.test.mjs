// C40b (T-593-D6-01): a slide holds at most 60 words even when a part's first clause is long (the cut never runs on to the next clause end).
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';

const uc = (id, name, extra = {}) => ({
  No: id, Name: name, usecase: name, 'Business Domain': 'Customer', Subdomain: 'Care', type: 'Risk', 'Analytics Technique': 'Classification',
  Statement: 'Open complaints approaching or exceeding sla target days without resolution expose the bank to regulatory escalation; sla breached is set reactively after the fact, leaving no alert queue.',
  Solution: "This use case supports the Complaints Manager's decision to intervene on open complaints before they breach their sla target days deadline, rather than reacting after the fact.",
  'Business Value': 'The Complaints Manager benefits by receiving a daily proactive alert queue of complaints approaching their sla target days limit, enabling intervention before breach.',
  Quality: 'Medium', 'Quality Score': 3, 'go/inspire Score': 6.8, ...extra,
});
const Y = (n) => [1, 2, 3].map((k) => ({ year: k, low: n * k * 0.6, likely: n * k, high: n * k * 1.4 }));
const UCS = [uc('AI02-UC02', 'Reduce Escalations', { 'go/inspire Score': 8.6, Quality: 'Very High' }), uc('AI02-UC08', 'Classify Root Causes'), uc('AI02-UC18', 'Spot SLA Breaches Early')];
const VALUES = { 'AI02-UC02': { amount: 1270000, yearly: Y(1270000), currency: 'USD', status: 'calculated', verb: 'CUT COST', story: '', factors: [{ name: 'Fee and interest income recovered on under-extended limits', share: 0.5 }] } };

test('every slide holds at most 60 words with long first clauses, valued or not', async () => {
  const zip = await JSZip.loadAsync(await buildAgentPptx({ businessName: 'Acme', useCases: UCS, values: VALUES, summary: ['A.', 'B.'], foundations: [], language: 'English', date: '2026-12-01' }));
  const over = [];
  for (const f of Object.keys(zip.files).filter((x) => /^ppt\/slides\/slide\d+\.xml$/.test(x))) {
    const n = [...(await zip.file(f).async('string')).matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((x) => x[1]).join(' ').split(/\s+/).filter(Boolean).length;
    if (n > 60) over.push([f, n]);
  }
  assert.deepEqual(over, []);
});
