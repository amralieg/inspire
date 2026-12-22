export const runOpenTarget = (rows) => (rows.find((r) => r.state === 'working') || rows.find((r) => r.state === 'waiting' || r.state === 'failed') || rows[0] || null);
