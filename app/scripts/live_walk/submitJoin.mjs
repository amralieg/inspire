// A build already previewing answers a submit with 409 "still previewing": the walk joins that build instead of failing.
export const isPreviewing409 = (r) => r.status === 409 && /still previewing/i.test(`${r.text || ''}${JSON.stringify(r.json || {})}`);
export async function submitOrJoin(api, path, body) {
  const r = await api('POST', path, body);
  if (r.ok) return { joined: false, r };
  if (isPreviewing409(r)) return { joined: true, r };
  throw new Error(`submit ${r.status} ${r.text}`);
}
