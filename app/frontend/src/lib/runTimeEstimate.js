// REQ-AUD-02: how long a suggested run takes to its first results, from its table and column counts. Pure; no backend duration is returned
// to the wizard, so the rate is a documented model: each table costs SEC_PER_TABLE (listing, classifying, profiling its comment) and each
// column SEC_PER_COLUMN (reading its name and comment). Unknown or zero tables gives null: never "0 min".
export const SEC_PER_TABLE = 20;
export const SEC_PER_COLUMN = 1;

export const estimateRunSeconds = (tableCount, columnCount = 0) => {
  const t = Number(tableCount);
  if (!Number.isFinite(t) || t <= 0) return null;
  const c = Number(columnCount);
  return t * SEC_PER_TABLE + (Number.isFinite(c) && c > 0 ? c * SEC_PER_COLUMN : 0);
};

// "about 6 min", "about 1 h 20 min"; null stays null.
export const formatEstimate = (seconds) => {
  if (!(seconds > 0)) return null;
  const min = Math.max(1, Math.round(seconds / 60));
  return `about ${min >= 60 ? `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}` : `${min} min`}`;
};

export const sumSeconds = (list) => { const known = list.filter((s) => s > 0); return known.length ? known.reduce((a, b) => a + b, 0) : null; };
