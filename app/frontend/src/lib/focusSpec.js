const KEYS = ['prompt', 'options'];
export const validFocusSpec = (s) => !!s && KEYS.every((k) => s[k] !== undefined) && Array.isArray(s.options) && s.options.length >= 2;
export const variedFocusSpec = (s) => new Set(s.options.map((o) => String(o.kind || o))).size >= 2;
export const resolveFocusSpec = (candidate, fallback) => (validFocusSpec(candidate) && variedFocusSpec(candidate) ? candidate : fallback);
