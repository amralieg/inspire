import { joinWords } from './implementWizard.js';
import { plainReason } from './useCaseFields.js';

const MESSAGE_KEYS = ['message', 'text', 'reason', 'summary', 'label'];

// REQ-165: the quality-bar count is rendered from the data by qualityBarCountText, once. A stored message can carry its own copy
// of the count in an older wording ("11 of 20 use cases found meet your Good bar"), so that clause is removed before the text
// is shown. The rest of the message (what was found, empty tables, the next step) is kept.
const STORED_COUNT_CLAUSE = /\b\d+ of \d+ use cases? (?:found )?meets? [^.;:]*?\bbar\b[.;:]?\s*/gi;
export function withoutStoredCount(text) {
  return String(text ?? '').replace(STORED_COUNT_CLAUSE, '').trim();
}

export function outcomeMessage(value) {
  if (value == null) return '';
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) return value.map(outcomeMessage).filter(Boolean).join('; ');
  if (typeof value === 'object') {
    for (const key of MESSAGE_KEYS) {
      if (typeof value[key] === 'string' && value[key].trim()) return value[key].trim();
    }
  }
  return '';
}

const count = (value, fallback) => {
  const n = Number(value);
  return value != null && value !== '' && Number.isFinite(n) ? n : fallback;
};

export const NO_USE_CASES_MESSAGE = 'The run produced no use cases. Open the run log to see which step failed, then run again.';
export const RUN_FAILED_MESSAGE = 'The run failed. Open the run log to see why.';

const FAILURE_TITLES = {
  no_model: 'No AI model available',
  no_tables: 'Nothing to read',
  no_use_cases: 'No use cases produced',
  cancelled: 'Run cancelled',
};

const domainUseCases = (r) => (Array.isArray(r.domains)
  ? r.domains.reduce((sum, d) => sum + (Array.isArray(d?.use_cases) ? d.use_cases.length : 0), 0)
  : null);

const DOCUMENT_WORDS = {
  'Markdown Catalog': 'Markdown readme',
  'CSV Catalog': 'CSV',
  'JSON Catalog': 'JSON',
  'Language Pack': 'translation',
};

export function missingDocumentsOf(results) {
  const r = results && typeof results === 'object' ? results : {};
  const byLanguage = new Map();
  const add = (language, what) => {
    const key = String(language || '').trim();
    if (!byLanguage.has(key)) byLanguage.set(key, { notWritten: [], englishOnly: [] });
    return byLanguage.get(key)[what];
  };
  for (const f of Array.isArray(r.failed_steps) ? r.failed_steps : []) {
    const step = String(f?.step || '').trim();
    if (!step || !DOCUMENT_WORDS[step]) continue;
    const into = add(f.language, 'notWritten');
    if (!into.includes(DOCUMENT_WORDS[step])) into.push(DOCUMENT_WORDS[step]);
  }
  const gaps = r.translation_gaps && typeof r.translation_gaps === 'object' ? r.translation_gaps : {};
  for (const [language, gap] of Object.entries(gaps)) {
    for (const artifact of Array.isArray(gap?.artifacts_in_english) ? gap.artifacts_in_english : []) {
      const into = add(language, 'englishOnly');
      if (String(artifact).trim() && !into.includes(String(artifact).trim())) into.push(String(artifact).trim());
    }
  }
  const lines = [];
  for (const [language, { notWritten, englishOnly }] of byLanguage) {
    if (notWritten.length) lines.push(language ? `Not written in ${language}: ${joinWords(notWritten)}.` : `Not written: ${joinWords(notWritten)}.`);
    if (englishOnly.length && language) lines.push(`Written in English only, not in ${language}: ${joinWords(englishOnly)}.`);
  }
  return lines;
}

// REQ-284: a failed analysis step (Strategy Alignment, Best of Best, ...) is not a document, so it never reads "Not written".
// It reads as what happened, with the step's own reason passed through the plain-reason helper.
export function unfinishedStepsOf(results) {
  const r = results && typeof results === 'object' ? results : {};
  const lines = [];
  for (const f of Array.isArray(r.failed_steps) ? r.failed_steps : []) {
    const step = String(f?.step || '').trim();
    if (!step || DOCUMENT_WORDS[step]) continue;
    const reason = plainReason(f?.error);
    const line = `${step} did not finish${reason ? `: ${reason}` : '.'}`;
    if (!lines.includes(line)) lines.push(line);
  }
  return lines;
}

// C71-MONITOR-NOUC: the run figures are read from the use-case table, so a read made while the run is live (0 so far) is stale once
// the run finishes. The read is repeated whenever the session's state changes (progress, completion, status), so a finished run is
// counted from the finished table and never from the first read.
export const figuresKeyOf = (session) => (session ? [session.processing_status, session.completed_on, session.completed_percent].map((v) => String(v ?? '')).join('|') : '');

export function liveCountsOf(figures) {
  return figures && Number.isFinite(Number(figures.total)) && figures.meets != null ? { found: Number(figures.total), meets: Number(figures.meets) } : null;
}

export function runOutcomeOf(results, counts = null) {
  const r = results && typeof results === 'object' ? results : {};
  const bar = r.quality_bar && typeof r.quality_bar === 'object' ? r.quality_bar : null;
  const known = count(counts?.found, count(bar?.found, domainUseCases(r)));
  const found = known ?? 0;
  const meets = count(counts?.meets, count(bar?.meets, found));
  const emptyTables = Array.isArray(bar?.empty_tables) ? bar.empty_tables.map(String).filter(Boolean) : [];
  const runMessage = withoutStoredCount(outcomeMessage(r.run_message));
  const empty = known === 0 && Object.keys(r).length > 0;
  const cancelled = r.run_status === 'cancelled';
  const failed = r.run_status === 'failed' || cancelled || empty;
  const failureKind = failed ? String(r.run_failure_kind || (cancelled ? 'cancelled' : empty ? 'no_use_cases' : 'error')) : '';
  const belowAll = found > 0 && meets === 0;
  const missingDocuments = missingDocumentsOf(r);
  const unfinishedSteps = unfinishedStepsOf(r);
  const warning = !failed && (r.run_status === 'warning' || belowAll || missingDocuments.length > 0 || unfinishedSteps.length > 0);
  const notes = [...new Set([outcomeMessage(r.selection_outcome), outcomeMessage(r.elite_outcome)].filter(Boolean))];
  return {
    failed,
    failureKind,
    failureTitle: failed ? (FAILURE_TITLES[failureKind] || 'Run failed') : '',
    warning,
    found,
    meets,
    below: Math.max(0, found - meets),
    mode: String(bar?.mode || ''),
    emptyTables,
    allTablesEmpty: emptyTables.length > 0 && bar?.all_tables_empty === true,
    message: runMessage || withoutStoredCount(outcomeMessage(bar)) || (empty ? NO_USE_CASES_MESSAGE : failed ? RUN_FAILED_MESSAGE : ''),
    barMessage: withoutStoredCount(outcomeMessage(bar)),
    notes,
    missingDocuments,
    unfinishedSteps,
  };
}

export function nextStepOf(outcome) {
  const o = outcome && typeof outcome === 'object' ? outcome : {};
  const empty = Array.isArray(o.emptyTables) ? o.emptyTables.length : 0;
  if (empty > 0) {
    return `add rows to the ${empty === 1 ? 'table that has' : `${empty} tables that have`} no rows yet (the Generate data page can add sample rows), then run again.`;
  }
  return 'point the run at tables that hold your business data, or pick a lower Use Cases Quality under Advanced Settings when you start it, then run again.';
}
