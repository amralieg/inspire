export const LIVE_STEP_STATUSES = ['ended_success', 'ended_warning'];
export const LIVE_COUNT_WORDS = 'so far';

const FIELD_WORDS = new Set(['name', 'use case', 'use_case', 'usecase', 'use case name', 'title', 'type', 'id', 'domain', 'business domain']);
const PLACEHOLDER = /^(?:use[ _-]?case[ _-]*\d*|example|sample|placeholder|tbd|todo|n\/?a|none|null|undefined|untitled|\.{2,}|<[^>]*>|\{[^}]*\}|\[[^\]]*\])$/i;

export function isPlaceholderName(value) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (text.length < 5) return true;
  return FIELD_WORDS.has(text.toLowerCase()) || PLACEHOLDER.test(text);
}

export function isPlaceholderUseCase(uc) {
  if (!uc || typeof uc !== 'object' || Array.isArray(uc)) return true;
  return isPlaceholderName(uc.Name);
}

const nameKey = (name) => String(name ?? '').replace(/\s+/g, ' ').trim().toLowerCase();

export function liveUseCasesOf(steps) {
  const byKey = new Map();
  const keyOfId = new Map();
  const keyOfName = new Map();
  const idToDomain = {};
  // REQ-591: a card is keyed by its use-case id and name together (two plans, or two batches, may number their rows the same or name two rows alike); a row with one of them keys by it.
  const put = (name, id, fields) => {
    const label = String(name ?? '').trim();
    const ident = String(id ?? '').trim();
    const named = label ? `n:${nameKey(label)}` : '';
    let key = ident && named ? `#${ident}|${named}` : ident ? keyOfId.get(ident) || `#${ident}` : named ? keyOfName.get(nameKey(label)) || named : '';
    if (ident && named && !byKey.has(key) && byKey.has(named) && !byKey.get(named).No) {
      byKey.set(key, byKey.get(named));
      byKey.delete(named);
    }
    if (!key) return;
    const existing = byKey.get(key) || {};
    byKey.set(key, { ...existing, ...fields(existing), Name: existing.Name || label, No: existing.No || ident });
    if (ident && !keyOfId.has(ident)) keyOfId.set(ident, key);
    if (label && !keyOfName.has(nameKey(label))) keyOfName.set(nameKey(label), key);
  };
  // Order by result_json.event_at (step_id is a per-run counter and overlaps across plans); stable for ties and rows without it.
  const eventAt = (step) => String(step?.result_json?.event_at || step?.last_updated || '');
  const ordered = (Array.isArray(steps) ? steps : []).map((step, i) => [step, i]).sort((a, b) => eventAt(a[0]).localeCompare(eventAt(b[0])) || a[1] - b[1]).map(([step]) => step);
  let finalSet = null;
  for (const step of ordered) {
    const rj = step?.result_json;
    if (!rj || typeof rj !== 'object') continue;
    const prompt = rj.prompt_name || '';
    if (Array.isArray(rj.final_use_cases)) finalSet = rj.final_use_cases;
    for (const uc of Array.isArray(rj.use_cases) ? rj.use_cases : []) {
      if (!uc || typeof uc !== 'object') continue;
      put(uc.name ?? uc.Name, uc.id ?? uc.No, (existing) => ({
        'Business Domain': uc.business_domain || uc['Business Domain'] || existing['Business Domain'] || '',
        Subdomain: uc.subdomain || uc.Subdomain || existing.Subdomain || '',
        type: uc.type || existing.type || '',
        Priority: uc.priority || uc.Priority || existing.Priority || '',
        ...(uc.name_with_technique ? { name_with_technique: uc.name_with_technique } : {}),
      }));
    }
    for (const sc of Array.isArray(rj.scored_use_cases) ? rj.scored_use_cases : []) {
      if (!sc || typeof sc !== 'object') continue;
      put(sc.name ?? sc.Name, sc.id ?? sc.No, (existing) => ({
        Priority: sc.priority || sc.Priority || existing.Priority || '',
        Quality: sc.quality || sc.Quality || existing.Quality || '',
        _value: sc.value || existing._value || '',
        _feasibility: sc.feasibility || existing._feasibility || '',
      }));
    }
    for (const row of Array.isArray(rj.rows) ? rj.rows : []) {
      if (row && typeof row === 'object') put(row.Name, row.No || row.id, () => ({ ...row }));
    }
    if (prompt === 'DOMAIN_FINDER_PROMPT' && Array.isArray(rj.domains)) {
      for (const d of rj.domains) for (const id of d?.use_case_ids || []) idToDomain[String(id)] = d?.domain_name || '';
    }
    if ((prompt === 'USE_CASE_GENIE_CODE_INSTRUCTION_GEN_PROMPT' || prompt === 'USE_CASE_SQL_GEN_PROMPT') && (rj.response_chars || rj.sql_preview)) {
      const match = String(rj.entity_id || '').match(/uc_(\d+)/);
      const key = match && keyOfId.get(match[1]);
      if (key) byKey.set(key, { ...byKey.get(key), _hasGenieCode: true });
    }
  }
  // REQ-593 C5: once dedup has ended, a card the dedup removed leaves the list (matched by id or name; an empty final set removes nothing).
  const kept = dedupFinished(steps) && finalSet?.length ? new Set(finalSet.flatMap((f) => [`#${f?.id}`, `n:${nameKey(f?.name)}`])) : null;
  const useCases = [];
  for (const uc of byKey.values()) {
    if (isPlaceholderUseCase(uc)) continue;
    if (kept && !kept.has(`#${uc.No}`) && !kept.has(`n:${nameKey(uc.Name)}`)) continue;
    if (!uc['Business Domain'] && idToDomain[String(uc.No)]) uc['Business Domain'] = idToDomain[String(uc.No)];
    useCases.push(uc);
  }
  return useCases;
}

export function liveDomainsOf(useCases) {
  const domainMap = new Map();
  for (const uc of useCases) {
    const name = uc['Business Domain'] || 'Uncategorized';
    if (!domainMap.has(name)) domainMap.set(name, []);
    domainMap.get(name).push(uc);
  }
  return Array.from(domainMap.entries()).map(([domain_name, use_cases]) => ({ domain_name, use_cases }));
}

// REQ-593 M3: the count is before dedup until the Use Cases Review step (the dedup) has ended; a run that is done has passed it, even with that step skipped.
export function dedupFinished(steps, runDone = false) {
  return runDone || (Array.isArray(steps) ? steps : []).some((s) => s?.stage_name === 'Review' && s?.step_name === 'Use Cases Review' && LIVE_STEP_STATUSES.includes(s?.status));
}

export const BEFORE_DEDUP_NOTE = 'before dedup (duplicates may remain)';

// A finished run (done) shows the final count with no "so far".
export function liveCountText(count, deduped = true, done = false) {
  const n = Number(count) || 0;
  return `${n} use case${n === 1 ? '' : 's'}${done ? '' : ` ${LIVE_COUNT_WORDS}${deduped ? '' : `, ${BEFORE_DEDUP_NOTE}`}`}`;
}
