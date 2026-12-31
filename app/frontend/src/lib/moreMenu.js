export const moreItemsOf = (items) => {
  const seen = new Set();
  return (Array.isArray(items) ? items : []).filter((item) => {
    const label = typeof item?.label === 'string' ? item.label.trim() : '';
    if (!label || item.hidden || seen.has(label)) return false;
    seen.add(label);
    return true;
  });
};
