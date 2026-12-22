export const grantRows = (grants) => grants.map((g) => ({ ...g, label: g.optional ? `${g.name} (optional)` : g.name, copy: true }));
export const blocksBuild = (grants) => grants.some((g) => !g.optional && !g.granted);
