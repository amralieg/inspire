export const groupByParent = (items) => {
  const m = new Map();
  for (const it of items) { const parent = String(it.name).split('.').slice(0, 2).join('.'); m.set(parent, [...(m.get(parent) || []), it.name]); }
  return [...m].map(([parent, children]) => ({ parent, children }));
};
export const scrollableList = (groups) => ({ groups, scroll: true, copyable: false });
