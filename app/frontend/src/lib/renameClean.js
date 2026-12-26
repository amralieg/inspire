export const cleanName = (stored, oldName) => (oldName && stored.endsWith(oldName) && stored.length > oldName.length ? stored.slice(0, stored.length - oldName.length) : stored);
