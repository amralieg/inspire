export const DEFAULT_STYLE = 'original';
export function styleChoices(styles, defaultId = DEFAULT_STYLE) {
  const seen = new Set();
  const unique = (Array.isArray(styles) ? styles : []).filter((s) => s?.id && !seen.has(s.id) && seen.add(s.id));
  return [...unique.filter((s) => s.id === defaultId), ...unique.filter((s) => s.id !== defaultId)];
}
