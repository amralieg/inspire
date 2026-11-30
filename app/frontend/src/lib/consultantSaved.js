// REQ-594k: what a run saved against consultant cost = hours (per use case, MVP, doc) x an hourly rate. Typical figures, editable in Settings.
export const CONSULTANT_DEFAULTS = { rate_per_hour: 250, currency: 'USD', hours_per_use_case: 6, hours_per_mvp: 80, hours_per_doc: 16 };
export const CONSULTANT_COPY = 'Typical rates; change them in Settings';
const KEY_ON = 'inspire_value_enabled';
const KEY_RATE = 'inspire_consultant_rate';

const n = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0);

export function consultantSaved(counts = {}, overrides = {}) {
  const c = { ...CONSULTANT_DEFAULTS, ...overrides };
  const hours = n(counts.use_cases) * c.hours_per_use_case + n(counts.mvps) * c.hours_per_mvp + n(counts.docs) * c.hours_per_doc;
  return { hours, amount: hours * c.rate_per_hour, currency: c.currency, rate_per_hour: c.rate_per_hour };
}

// Settings (W6): the tick defaults to on; the rate falls back to the default when empty or not a positive number.
export function consultantPrefs(storage = globalThis.localStorage) {
  let on = true; let rate;
  try { on = storage?.getItem(KEY_ON) !== 'false'; rate = n(storage?.getItem(KEY_RATE)); } catch { /* no storage */ }
  return { enabled: on, overrides: rate ? { rate_per_hour: rate } : {} };
}
export function setConsultantPrefs({ enabled, rate }, storage = globalThis.localStorage) {
  try {
    if (enabled !== undefined) storage.setItem(KEY_ON, String(enabled));
    if (rate !== undefined) storage.setItem(KEY_RATE, String(rate));
  } catch { /* no storage */ }
}
