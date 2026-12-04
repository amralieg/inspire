import { DEFAULT_CURRENCY } from './moneyDefaults.js';

// REQ-789/REQ-UPG-01: the currency is picked once, on step 1 of the start wizard, and remembered here under the run's session id.
// The value screens only read it. A run started before this build has none, so it falls back to the currency its value was saved in, then USD.
const KEY = 'inspire_run_currency:';
const store = () => { try { return window.localStorage; } catch { return null; } };
export const rememberRunCurrency = (sessionId, code) => { try { if (sessionId && code) store()?.setItem(`${KEY}${sessionId}`, code); } catch { /* storage full or blocked: the label falls back */ } };
export function runCurrencyOf(sessionId, saved) {
  let code = '';
  try { code = (sessionId && store()?.getItem(`${KEY}${sessionId}`)) || ''; } catch { /* blocked storage */ }
  return code || saved?.currency || DEFAULT_CURRENCY;
}
