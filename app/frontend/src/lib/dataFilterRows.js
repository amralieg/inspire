export const filterRows = (u) => (Array.isArray(u?.data_filters) ? u.data_filters.filter((f) => f && f.column) : []);
export const filterColumnNames = (useCases) => [...new Set((useCases || []).flatMap((u) => filterRows(u).map((f) => String(f.column))))];
