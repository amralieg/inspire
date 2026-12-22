export function manualValueProblem({ amount = '', by = '', reason = '' } = {}) {
  const text = String(amount ?? '').trim();
  const n = Number(text);
  const lacking = [!(text !== '' && Number.isFinite(n) && n >= 0) && 'the number', !String(by ?? '').trim() && 'by whom', !String(reason ?? '').trim() && 'the reason'].filter(Boolean);
  if (!lacking.length) return '';
  return text !== '' && Number.isFinite(n) && n < 0 && lacking.length === 1 ? 'The number cannot be negative.' : `Fill in ${lacking.join(', ')}.`;
}
