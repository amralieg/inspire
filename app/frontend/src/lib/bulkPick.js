export const runPickIds = (useCases, idOf) => (useCases || []).map(idOf).filter(Boolean);
