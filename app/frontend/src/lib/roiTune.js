export const DEFAULT_SETTINGS = { tuneFromData: true };
export const tuneValue = (settings, estimate, observed) => ((settings?.tuneFromData ?? DEFAULT_SETTINGS.tuneFromData) && observed != null ? observed : estimate);
export const roiBox = (value, cost) => (cost > 0 ? { position: 'beside-value', roi: (value - cost) / cost } : null);
