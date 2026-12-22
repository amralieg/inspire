// C27 (REQ-564): the story every document tells around its use cases (PDF, Word, infographic): the executive summary, what the catalog
// is for and the business domains list. Amr (27 Nov): "execu summey very short, not in own page, no domains list, what it is for".
// Every number and name comes from the use cases, their values and the session summary; nothing is invented.
// Input: a docModel (buildDocModel) or an agent model (buildAgentModel): { businessName, summary?, useCases | ranked }.
import { ucFacts } from './designs/ucCharts.js';
import { fieldOf } from '../useCaseFields.js';
import { moneyText } from '../valueWizard.js';
import { plainBusiness } from './docText.js';
import { joinWords } from '../implementWizard.js';

const HIGH = ['Ultra High', 'Very High', 'High'];
const listOf = (model) => (Array.isArray(model?.useCases) ? model.useCases : Array.isArray(model?.ranked) ? model.ranked : []);
const fmt = (v) => (Number.isInteger(v) ? String(v) : v.toFixed(1));
const firstSentence = (t) => { const x = plainBusiness(String(t ?? '').trim()).split(/(?<=[.!?])\s/)[0].trim(); return x && !/[.!?]$/.test(x) ? `${x}.` : x; };
const statementOf = (u) => u?.statement || (Array.isArray(u?.narrative) ? (u.narrative.find((n) => n[0] === 'statement') || [])[2] : '') || '';
const byScore = (a, b) => (b.f.score ?? -1) - (a.f.score ?? -1) || (b.f.priority ?? -1) - (a.f.priority ?? -1) || a.f.id.localeCompare(b.f.id);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const wordCount = (s) => s.split(/\s+/).filter(Boolean).length; // REQ-808: every token a reader counts (numbers, "1.", "$100K" too), the same count the 300-word cap is tested with

// The business domains of the portfolio: domain, use case count, value, best score and one line built from its use cases.
export function domainsListOf(useCases) {
  const rows = new Map();
  for (const u of useCases || []) {
    const f = ucFacts(u); const k = f.domain || 'Other';
    if (!rows.has(k)) rows.set(k, { domain: k, count: 0, amount: 0, currency: f.currency, nWithValue: 0, bestScore: null, subs: new Map(), items: [] });
    const r = rows.get(k); r.count += 1; r.items.push({ f, u });
    if (f.amount !== null && f.currency === r.currency) { r.amount += f.amount; r.nWithValue += 1; }
    if (f.score !== null) r.bestScore = Math.max(r.bestScore ?? -Infinity, f.score);
    if (f.subdomain) r.subs.set(f.subdomain, (r.subs.get(f.subdomain) || 0) + 1);
  }
  return [...rows.values()].map((r) => {
    const lead = [...r.items].sort(byScore)[0];
    const subs = [...r.subs].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n]) => n);
    const techniques = [...new Set(r.items.map((x) => x.f.technique).filter(Boolean))].slice(0, 2);
    const description = [subs.length ? `Covers ${joinWords(subs)}` : '', techniques.length ? `with ${joinWords(techniques.map((t) => t.toLowerCase()))}` : '']
      .filter(Boolean).join(' ') + (lead?.f.name ? `${subs.length || techniques.length ? '; ' : ''}leads with ${lead.f.name}.` : '.');
    return { domain: r.domain, count: r.count, value: r.nWithValue ? { amount: r.amount, currency: r.currency, text: moneyText(r.currency, r.amount), n: r.nWithValue } : null,
      bestScore: r.bestScore, description: description.replace(/^./, (c) => c.toUpperCase()) };
  }).sort((a, b) => (b.value?.amount || 0) - (a.value?.amount || 0) || b.count - a.count || (b.bestScore ?? 0) - (a.bestScore ?? 0) || a.domain.localeCompare(b.domain));
}

// The executive summary (REQ-808), five short labelled paragraphs, answer first: the opportunity, the story, what Inspire did, where to start, the next step.
// Every number and name comes from the use cases, their values and the session summary. Paragraphs are plain strings.
export const EXEC_LABEL = /^(The opportunity|The story|What go\/inspire did|Where to start|Next step)\. /; // the lead-in a renderer sets apart from the body
export function execSummaryParas(model, { statements = true, runTotal = null } = {}) {
  const list = listOf(model).map((u) => ({ u, f: ucFacts(u) }));
  const n = list.length; const name = String(model?.businessName || '').trim() || 'the business';
  if (!n) return [`No use cases were found for ${name} in this run.`];
  const domains = domainsListOf(list.map((x) => x.u));
  const summary = (Array.isArray(model?.summary) ? model.summary : []).map((p) => plainBusiness(String(p || '').trim())).filter(Boolean);
  const high = list.filter((x) => HIGH.includes(x.f.quality)).length;
  const valued = list.filter((x) => x.f.amount !== null); const cur = valued[0]?.f.currency; const same = valued.filter((x) => x.f.currency === cur);
  const byValue = [...same].sort((a, b) => b.f.amount - a.f.amount || byScore(a, b));
  const top = (byValue.length ? [...byValue, ...list.filter((x) => !same.includes(x)).sort(byScore)] : [...list].sort(byScore)).slice(0, 3);
  // REQ-530: the run's counted total (runValueTotal) wins over a plain sum, so the summary reads the number the header and the value map read.
  const total = runTotal ? runTotal.amount : same.reduce((a, x) => a + x.f.amount, 0);
  const nValued = runTotal ? runTotal.n : same.length; const totalCur = runTotal ? runTotal.currency : cur;
  const share = total > 0 ? Math.min(100, Math.round((top.filter((x) => same.includes(x)).reduce((a, x) => a + x.f.amount, 0) / total) * 100)) : 0;
  const out = [];
  const topDomains = domains.length ? ` Top domains: ${domains.slice(0, 3).map((d) => `${d.domain} (${plural(d.count, 'use case', 'use cases')}${d.value ? `, ${d.value.text} a year` : ''})`).join(', ')}.` : '';
  out.push((total > 0
    ? `The opportunity. ${name} can capture ${moneyText(totalCur, total, model.language)} a year from ${plural(nValued, 'AI use case', 'AI use cases')}; the top ${top.length === 1 ? 'one carries' : `${top.length} carry`} ${share}% of it. These are estimates to prioritize, not promised results.`
      + `${valued.length < n ? ` ${plural(n - valued.length, 'use case has', 'use cases have')} no value yet.` : ` All ${n} carry a value estimate.`}`
      + ` The use cases cover ${joinWords(domains.slice(0, 3).map((d) => `${d.domain} (${d.count})`))}${domains.length > 3 ? ` and ${plural(domains.length - 3, 'other area', 'other areas')}` : ''}.`
    : `The opportunity. ${name} has ${plural(n, 'AI use case', 'AI use cases')}; the strongest is ${top[0].f.name}${top[0].f.score !== null ? ` (go/inspire Score ${fmt(top[0].f.score)})` : ''}. They cover ${joinWords(domains.slice(0, 3).map((d) => d.domain))}. No use case has a value yet; the value wizard works out the yearly value.`) + topDomains); // REQ-1539: the opportunity names the top domains; the PPTX short form keeps them (briefExecSummary)
  const outside = (Array.isArray(model?.outside) ? model.outside : []).map((x) => String(x).toLowerCase());
  const story = (outside.length ? summary.join(' ').split(/(?<=[.!?])\s+/).filter((s) => !outside.some((o) => s.toLowerCase().includes(o))) : summary).join(' ');
  if (story) out.push(`The story. ${story}`);
  // The distinct tables the use cases draw on (the use case's tables, split as docModel splits 'Tables Involved'), and the schemas of the fully qualified ones.
  const tables = [...new Set(list.flatMap(({ u }) => (Array.isArray(u?.tables) ? u.tables : String(fieldOf(u?.uc && typeof u.uc === 'object' ? u.uc : u, 'Tables Involved', 'tables_involved') ?? '').split(/[,;\n]+/)).map((t) => String(t).trim().replace(/`/g, '').toLowerCase()).filter(Boolean)))];
  const schemas = new Set(tables.map((t) => t.split('.')).filter((q) => q.length === 3).map((q) => `${q[0]}.${q[1]}`));
  out.push(`What go/inspire did. go/inspire ${schemas.size ? `read the metadata of ${plural(schemas.size, 'schema', 'schemas')} and ` : ''}${tables.length ? `drew on ${plural(tables.length, 'table', 'tables')} to produce ` : 'produced '}${plural(n, 'AI use case', 'AI use cases')} across ${plural(domains.length, 'business domain', 'business domains')}${high ? `; ${high} of ${n} are rated High quality or better` : ''}.`);
  const line = (x, i, st) => `${i + 1}. ${x.f.name} (${x.f.domain || 'Other'}${x.f.amount !== null ? `, ${x.f.valueText} a year` : ''}${x.f.score !== null ? `, go/inspire Score ${fmt(x.f.score)}` : ''})${st ? `: ${firstSentence(statementOf(x.u))}` : ''}`;
  const head = 'Where to start. ';
  const at = out.push(`${head}${top.map((x, i) => line(x, i, true)).join(' ')}`) - 1;
  const feas = list.filter((x) => x.f.feasibility !== null);
  const quick = (feas.length ? [...feas].sort((a, b) => b.f.feasibility - a.f.feasibility || byScore(a, b)) : list.filter((x) => HIGH.includes(x.f.quality)).sort(byScore)).filter((x) => !top.includes(x)).slice(0, 2);
  out.push(`Next step. 1. Start with ${top[0].f.name} as a first version${top[0].f.amount !== null ? `, the largest value (${top[0].f.valueText} a year)` : ', the strongest opportunity'}.`
    + `${quick.length ? ` 2. Add ${joinWords(quick.map((x) => x.f.name))} as ${quick.length === 1 ? 'a quick win' : 'quick wins'}, so the team learns fast.` : ''}`
    + ` ${quick.length ? 3 : 2}. Confirm the data with its owners, build it with Databricks AI, then measure the value it delivers.`);
  // Keep the summary to 300 words: the top use cases lose their statements first (REQ-820: also when a page or slide has no room for them).
  if (!statements || wordCount(out.join(' ')) > 300) out[at] = `${head}${top.map((x, i) => line(x, i, false)).join(' ')}`;
  return out;
}

// REQ-820: the summary is ONE page or slide. fitExecSummary picks what a renderer draws: the full text, then without the "Where to start" statements,
// then whole sentences off the longest paragraph (never a word, never an ellipsis), then the type stepped down through sizes (largest first, the last is the decided minimum).
// measure(paras, size) is the renderer's own height model, room its space; the paragraphs are the English ones or the translated ones the renderer shows.
const sentencesOf = (p) => { const label = EXEC_LABEL.exec(p)?.[0] || ''; return { label, parts: p.slice(label.length).split(/(?<=[.!?\u061F\u06D4\u3002])\s+/).filter(Boolean) }; };
const wholeWords = (t, max) => { const w = String(t).split(/\s+/); let k = 0; for (let n = 0; k < w.length && n + w[k].length + (k ? 1 : 0) <= max; k += 1) n += w[k].length + (k ? 1 : 0); k = Math.max(1, k); while (k > 1 && /^(on|of|to|in|for|by|with|at|from|the|a|an|as|and|or|every|each|all|per|across)$/i.test(w[k - 1])) k -= 1; return w.slice(0, k).join(' ').replace(/[,;:]$/, ''); };
const shorter = (paras) => {
  let best = -1; let most = 1;
  paras.forEach((p, i) => {
    const { label, parts } = sentencesOf(p); const keep = !label && parts[0] && parts[0].split(/\s+/).length <= 3 ? 2 : 1; // an unlabelled first sentence of up to 3 words is a translated lead-in
    if (/^(?:[^.]{1,40}\. )?1\. /.test(p) || parts.length <= keep) return; // a numbered list is cut by its statements, not by items
    if (parts.length > most) { most = parts.length; best = i; }
  });
  if (best < 0) { // no sentence is left to drop: the last of the "Where to start" use cases goes (whole items, down to one)
    const at = paras.findIndex((p) => /^Where to start\. 1\. /.test(p)); const items = at < 0 ? [] : paras[at].slice('Where to start. '.length).split(/\s(?=\d\. )/);
    return items.length > 1 ? paras.map((p, i) => (i === at ? `Where to start. ${items.slice(0, -1).join(' ')}` : p)) : null;
  }
  const { label, parts } = sentencesOf(paras[best]);
  return paras.map((p, i) => (i === best ? `${label}${parts.slice(0, -1).join(' ')}` : p));
};
// A short form (PPTX, REQ-593 D4-D6): each labelled paragraph keeps its label and first clause, "Where to start" only the names of up to 3 use cases,
// the longest body losing its last whole word until the total is within `words` (label words count).
const wc = (t) => String(t).split(/\s+/).filter(Boolean).length;
const STOP = /^(on|of|to|in|for|by|with|at|from|the|a|an|as|and|or|every|each|all|per|across)$/i;
const cutLast = (b) => { // a numbered list loses its last item, other text its last word (and any dangling small word)
  const items = b.split(/\s(?=\d\. )/); if (items.length > 1) return items.slice(0, -1).join(' ');
  const w = b.split(/\s+/).slice(0, -1); while (w.length > 1 && STOP.test(w.at(-1))) w.pop();
  return w.join(' ').replace(/[,;:]$/, '');
};
export function briefExecSummary(paras, words) {
  const out = paras.map((p) => {
    const { label, parts } = sentencesOf(p); const rest = p.slice(label.length);
    if (/^1\. /.test(rest)) { // a numbered list: the names for "Where to start" (up to 3), the first item up to its comma otherwise
      const items = rest.split(/\s(?=\d\. )/);
      return /^Where to start\. $/.test(label) ? `${label}${items.slice(0, 3).map((i) => i.replace(/\s*\(.*$/, '').replace(/[.:;,]$/, '')).join(' ')}` : `${label}${items[0].split(/[,;]/)[0].replace(/\.$/, '')}`;
    }
    if (/^The opportunity\. $/.test(label)) { const td = parts.find((x) => /^Top domains: /.test(x)); const first = parts.find((x) => x !== td) || rest; return `${label}${first.split(/;|, | - /)[0].replace(/\.$/, '')}.${td ? ` Top domains: ${td.slice(13).replace(/\s*\([^)]*\)/g, '').replace(/\.$/, '')}.` : ''}`; } // the opportunity's first clause and the domain names
    if (/^What go\/inspire did\. $/.test(label) && / produce /.test(rest)) return `${label}${rest.split(/ produce /)[1].split(';')[0].replace(/\.$/, '')}`; // the scope: the use cases produced and the domains they cover (REQ-1539)
    return `${label}${(parts[0] || rest).split(/;|, | - /)[0].replace(/:$/, '')}`; // a whole first sentence keeps its full stop
  });
  // The story's first sentence is kept whole while another paragraph can still give up words (down to 4 words each, then 2, the story last, so the slide stays within the budget).
  // REQ-808/810: the opportunity keeps its words up to the money and the next step its whole first action: a slide that loses them does not tell the opportunity or say what to do.
  const money = (p) => { const w = p.slice(sentencesOf(p).label.length).split(/\s+/); const k = w.findIndex((x) => /^[^\p{L}\s]*\d/u.test(x)); return k < 0 ? 4 : k + 1; };
  const whole = out.map((p) => /^(The story|Next step)\. /.test(p)); const opp = out.map((p) => /^The opportunity\. /.test(p));
  const keep = out.map((p, i) => (whole[i] ? wc(p.slice(sentencesOf(p).label.length)) : opp[i] ? (/ Top domains: /.test(p) ? wc(p.slice(sentencesOf(p).label.length).split(' Top domains: ')[0]) + 3 : Math.max(4, money(p))) : /^Where to start\. /.test(p) ? wc(p.slice(sentencesOf(p).label.length).split(/\s(?=\d\. )/)[0]) : 4)); // the opportunity keeps its words up to the money and "Top domains:" with the first domain name (REQ-1539)
  for (const floor of [(i) => keep[i], (i) => (whole[i] || /^Where to start\. /.test(out[i]) ? keep[i] : opp[i] ? (/ Top domains: /.test(out[i]) ? keep[i] : Math.max(4, money(out[i]))) : 2)]) {
    for (;;) {
      if (out.reduce((a, p) => a + wc(p), 0) <= words) return out;
      const body = out.map((p) => p.slice(sentencesOf(p).label.length));
      const at = body.reduce((best, b, i) => (wc(b) > floor(i) && (best < 0 || wc(b) > wc(body[best])) ? i : best), -1);
      if (at < 0) break;
      out[at] = out[at].slice(0, out[at].length - body[at].length) + cutLast(body[at]);
    }
  }
  // T-593-D6-01: even at the floors the labels and bodies may not fit (a long notice, many tiles): "Where to start" goes whole first; the work done and the next step only when even the labels and four-word floors of the rest exceed the budget (REQ-808; the speaker notes keep them).
  for (const label of [/^The story\. /, /^Where to start\. /, /^What go\/inspire did\. /, /^Next step\. /]) {
    if (out.reduce((a, p) => a + wc(p), 0) <= words) break;
    const at = out.findIndex((p) => label.test(p)); if (at >= 0) out.splice(at, 1);
  }
  // Last, when a notice and tiles leave almost no room: the story's first sentence gives way word by word (down to 2 words) rather than the slide running over.
  for (let at = out.findIndex((p) => /^The story\. /.test(p)); at >= 0 && out.reduce((a, p) => a + wc(p), 0) > words && wc(out[at]) > 4;) out[at] = `The story. ${cutLast(out[at].slice(11))}`;
  return out;
}
export function fitExecSummary(model, base, { sizes, room, measure, words }) {
  const english = base.join('\n') === execSummaryParas(model).join('\n');
  const stages = [words ? briefExecSummary(base, words) : base];
  if (english && !words) { const lean = execSummaryParas(model, { statements: false }); if (lean.join('\n') !== base.join('\n')) stages.push(lean); }
  for (let next = shorter(stages.at(-1)); next; next = shorter(next)) stages.push(next);
  // Last: a long use case name is shown by its first whole words (the use case page keeps the full name); no word is cut and no ellipsis is added.
  if (english) {
    const names = [...new Set(listOf(model).map((u) => ucFacts(u).name).filter(Boolean))].sort((a, b) => b.length - a.length);
    for (const max of [70, 45]) {
      const swap = (t) => names.reduce((x, n) => (n.length > max ? x.split(n).join(wholeWords(n, max)) : x), t);
      const next = stages.at(-1).map(swap); if (next.join('\n') !== stages.at(-1).join('\n')) stages.push(next);
    }
    // Then the domain leaves the "Where to start" lines (it is in the list of domains and on the use case page).
    const domains = [...new Set(listOf(model).map((u) => ucFacts(u).domain || 'Other'))].sort((a, b) => b.length - a.length);
    const bare = stages.at(-1).map((p) => (/^Where to start\. /.test(p) ? domains.reduce((x, d) => x.split(`(${d}, `).join('(').split(` (${d})`).join(''), p) : p));
    if (bare.join('\n') !== stages.at(-1).join('\n')) stages.push(bare);
  }
  const fits = (ps, z) => measure(ps, z) <= room;
  const whole = stages.find((ps) => fits(ps, sizes[0]));
  if (whole) return { paras: whole, size: sizes[0] };
  const last = stages.at(-1);
  return { paras: last, size: sizes.slice(1).find((z) => fits(last, z)) || sizes.at(-1) };
}
// The paragraphs a document shows: the English story, or the translated one (else the translated session summary after `skip` bar notices).
export const execShown = (m, skip = 0) => {
  if (m.language === 'English') return execSummaryParas(m).map((p, i) => storyPick(m.story, `exec|${i}`, p));
  const ps = execSummaryParas(m).map((p, i) => m.story?.[`${STORY_PREFIX}exec|${i}`]).filter(Boolean);
  return ps.length ? ps : m.executive.slice(skip);
};

// What this catalog is for and how to read it, with the portfolio's own counts.
export function purposeParas(model) {
  const list = listOf(model); const n = list.length; const name = String(model?.businessName || '').trim() || 'the business';
  const d = new Set(list.map((u) => ucFacts(u).domain || 'Other')).size;
  return [
    `This catalog lists ${plural(n, 'AI use case', 'AI use cases')} that go/inspire found in the data of ${name}, grouped into ${plural(d, 'business domain', 'business domains')}. It is written for the business sponsors who choose what to build, and for the data teams who build it on Databricks.`,
    'Use it to choose. Each use case says the problem it solves, the solution, who sponsors it, the business value and how success is measured. The scores rank the portfolio on one scale, so the strongest opportunities come first.',
    'Each use case page carries two charts. The first shows the kind of result its analytics technique produces (a forecast, a risk list or a segmentation); it is labeled as an illustrative shape, not measured data. The second shows its real scores, or its value by year when the value is known.',
    'A good way to start: pick one top opportunity and one quick win, confirm the data with its owners, then build the first version with Databricks AI and measure the value it delivers.',
  ];
}

// C28 (REQ-564): the story texts a non-English document translates with the data, under stable keys (no per-use-case duplicates):
// story|exec|<i>, story|purpose|<i>, story|domain|<domain>. storyOf reads them back; with no translation the English stays.
export const STORY_PREFIX = 'story|';
export function storyTexts(model) {
  const out = {};
  execSummaryParas(model).forEach((p, i) => { out[`${STORY_PREFIX}exec|${i}`] = p; });
  purposeParas(model).forEach((p, i) => { out[`${STORY_PREFIX}purpose|${i}`] = p; });
  domainsListOf(listOf(model)).forEach((d) => { out[`${STORY_PREFIX}domain|${d.domain}`] = d.description.replace(/;.*$/, '.'); });
  return out;
}
export const storyFrom = (translated) => Object.fromEntries(Object.entries(translated || {}).filter(([k, v]) => k.startsWith(STORY_PREFIX) && typeof v === 'string' && v.trim()));
export const storyPick = (story, key, english) => story?.[`${STORY_PREFIX}${key}`] || english;

export const shortSentences = (t) => { const out = []; let n = 0; for (const x of String(t || '').match(/[^.!?]+[.!?]+\s*|[^.!?]+$/g) || []) { n += x.split(/\s+/).filter(Boolean).length; if (out.length && n > 60) break; out.push(x); } return out.join('').trim(); }; // REQ-564: whole sentences up to about 60 words
