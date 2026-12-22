export function askControlOf(ask, value, dataValue) {
  const fromData = ask?.source === 'data';
  const typed = value !== undefined && value !== null && value !== '';
  const data = Number.isFinite(Number(dataValue)) && dataValue !== null && dataValue !== '' ? Number(dataValue) : null;
  return { fromData, slider: true, value: typed ? value : fromData && data !== null ? data : value };
}
