// A build already previewing answers a submit with 409 "still previewing": the walk joins that build instead of failing.
export const isRunning409 = (r) => r.status === 409 && /still (previewing|filling)/i.test(`${r.text || ''}${JSON.stringify(r.json || {})}`);
export async function submitOrJoin(api, path, body) {
  const r = await api('POST', path, body);
  if (r.ok) return { joined: false, r };
  if (isRunning409(r)) return { joined: true, r };
  throw new Error(`submit ${r.status} ${r.text}`);
}
// Status of the awaited build: a failed or ready build of an older spec version is stale, not the awaited one.
export const buildState = (s, minVer) => (s.ver < minVer ? 'wait' : s.st === 'failed' ? 'failed' : /^ready/.test(s.st) ? 'ready' : 'wait');
