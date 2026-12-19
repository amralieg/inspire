// A bare --alert-email parses as boolean true: give the wizard a real address, since "true" is rejected as not an email.
export function alertEmailValue(v) { return typeof v === 'string' && v.includes('@') ? v : 'walk-check@example.com'; }
