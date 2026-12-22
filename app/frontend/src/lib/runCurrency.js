import { DEFAULT_CURRENCY } from './moneyDefaults.js';

// REQ-789/REQ-UPG-01: the currency is picked once, on step 1 of the start wizard, and remembered here under the run's session id.
// The value screens only read it. A run started before this build has none, so it falls back to the currency its value was saved in, then USD.
const KEY = 'inspire_run_currency:';
const store = () => { try { return window.localStorage; } catch { return null; } };
export const rememberRunCurrency = (sessionId, code) => { try { if (sessionId && code) store()?.setItem(`${KEY}${sessionId}`, code); } catch { /* storage full or blocked: the label falls back */ } };
// C47-CUJ-B-BUG-17: the server owns the run currency (run_currency on each listed run); localStorage is only the first paint before the list arrives.
const fromServer = new Map();
export const noteRunCurrencies = (runs) => { for (const r of runs || []) if (r?.session_id != null && r.run_currency) fromServer.set(String(r.session_id), r.run_currency); };
export function runCurrencyOf(sessionId, saved) {
  if (sessionId != null && fromServer.has(String(sessionId))) return fromServer.get(String(sessionId));
  let code = '';
  try { code = (sessionId && store()?.getItem(`${KEY}${sessionId}`)) || ''; } catch { /* blocked storage */ }
  return code || saved?.currency || DEFAULT_CURRENCY;
}
export const unitOf = (currency, runCode) => currency || runCode || DEFAULT_CURRENCY;
