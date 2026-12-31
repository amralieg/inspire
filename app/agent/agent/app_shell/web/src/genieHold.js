// REQ-092 / REQ-1174: a session with the closed flag lands on Screen; the flag is set when Screen is chosen and cleared when Genie is.
const KEY = 'inspire-genie-closed';
const session = () => { try { return window.sessionStorage; } catch { return null; } };

export const genieClosed = (storage = session()) => { try { return storage?.getItem(KEY) === '1'; } catch { return false; } };
export const holdGenie = (closed, storage = session()) => { try { if (closed) storage?.setItem(KEY, '1'); else storage?.removeItem(KEY); } catch { /* storage unavailable: nothing to hold */ } };
