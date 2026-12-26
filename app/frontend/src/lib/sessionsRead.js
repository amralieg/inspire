export const sessionsUrl = (scope, all) => {
  const query = new URLSearchParams({ ...scope, ...(all ? { all: '1' } : {}) });
  return `/api/inspire/sessions?${query}`;
};

export async function readSessionsShortThenFull(read, scope, { signal } = {}) {
  await read(sessionsUrl(scope, false), false, signal);
  if (signal?.aborted) throw Object.assign(new Error('aborted'), { name: 'AbortError' });
  return read(sessionsUrl(scope, true), true, signal);
}
