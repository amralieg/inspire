export const findScope = (picked, accessible) => {
  const open = new Set(accessible || []);
  const kept = (picked || []).filter((name) => open.has(name));
  return kept.length ? kept : [...open];
};
