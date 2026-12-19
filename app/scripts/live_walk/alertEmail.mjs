// A bare --alert-email parses as boolean true and "true" is not an address. The product accepts only workspace users as alert recipients
// (plan returns 400 otherwise), so a made-up address cannot work: take the explicit address or WALK_ALERT_EMAIL (a workspace user), else fail loudly.
export function alertEmailValue(v, env = process.env) {
  if (typeof v === 'string' && v.includes('@')) return v;
  if (env.WALK_ALERT_EMAIL && env.WALK_ALERT_EMAIL.includes('@')) return env.WALK_ALERT_EMAIL;
  throw new Error('--alert-email needs a workspace user address (--alert-email <address> or WALK_ALERT_EMAIL): the product rejects alert recipients who are not workspace users');
}
