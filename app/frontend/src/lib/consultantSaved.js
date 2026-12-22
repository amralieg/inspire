import { hasShippedGenieCode } from './useCaseFields.js';
// REQ-594k: what a run saved against consultant cost = hours (per use case, MVP, doc) x an hourly rate. Typical figures, editable in Settings.
export const CONSULTANT_DEFAULTS = { rate_per_hour: 250, currency: 'USD', hours_per_use_case: 6, hours_per_mvp: 80, hours_per_doc: 16 };
export const CONSULTANT_COPY = 'Typical rates; change them in Settings';
const KEY_ON = 'inspire_value_enabled';

const n = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0);

// F18 / REQ-594k: the ONE definition of the counts every surface feeds consultantSaved (Results, Start, Monitor, Runs, docs). A use case is an active use case of the run;
// an MVP is a use case whose latest MVP build is live (mvpsLive; never a Discovery notebook, never a build only started); a document is a use case with generated docs.
// mvpsLive stays null while the MVP history loads, so no surface shows a low figure that later jumps.
export const consultantCounts = ({ useCases, mvpsLive, docs }) => ({ use_cases: n(useCases), mvps: mvpsLive == null ? null : n(mvpsLive), docs: n(docs) });

export function consultantSaved(counts = {}, overrides = {}) {
  const c = { ...CONSULTANT_DEFAULTS, ...overrides };
  const hours = n(counts.use_cases) * c.hours_per_use_case + n(counts.mvps) * c.hours_per_mvp + n(counts.docs) * c.hours_per_doc;
  return { hours, amount: hours * c.rate_per_hour, currency: c.currency, rate_per_hour: c.rate_per_hour };
}

// F18 (C47-CUJ-C-F18): the ONE figure the documents (docs model, strategy PDF/PPTX infographic, Excel Summary) show. rows: the run's use cases (live MVP and document flags); picked: the use cases the document lists.
// Without any mvp_live flag the live MVPs are the picked use cases that carry a Discovery notebook. Null when switched off in Settings.
export function runConsultantSaved(rows, picked, prefs = consultantPrefs(), currency = '') {
  if (!prefs.enabled) return null;
  const mvpsLive = rows.some((u) => typeof u.mvp_live === 'boolean') ? rows.filter((u) => u.mvp_live).length : picked.filter((u) => String(u.notebook_path ?? '').trim() || hasShippedGenieCode(u)).length;
  return consultantSaved(consultantCounts({ useCases: picked.length, mvpsLive, docs: Math.max(1, rows.filter((u) => u.docs_generated_at).length) }), currency ? { ...prefs.overrides, currency } : prefs.overrides);
}

// Settings (W6) and the Review card (REQ-609): the tick defaults to on; the rate and the hours each fall back to the typical figure when empty or not a positive number.
const KEYS = { rate_per_hour: 'inspire_consultant_rate', hours_per_use_case: 'inspire_consultant_hours_uc', hours_per_mvp: 'inspire_consultant_hours_mvp', hours_per_doc: 'inspire_consultant_hours_doc' };
export function consultantPrefs(storage = globalThis.localStorage) {
  let on = true; const overrides = {};
  try { on = storage?.getItem(KEY_ON) !== 'false'; for (const [k, key] of Object.entries(KEYS)) { const v = n(storage?.getItem(key)); if (v) overrides[k] = v; } } catch { /* no storage */ }
  return { enabled: on, overrides };
}
// A positive number is saved; null or an empty value clears the figure back to the typical one.
export function setConsultantPrefs({ enabled, ...figures }, storage = globalThis.localStorage) {
  try {
    if (enabled !== undefined) storage.setItem(KEY_ON, String(enabled));
    for (const [k, key] of Object.entries(KEYS)) {
      const v = figures[k === 'rate_per_hour' ? 'rate' : k];
      if (v === undefined) continue;
      if (n(v)) storage.setItem(key, String(n(v))); else storage.removeItem(key);
    }
  } catch { /* no storage */ }
}
