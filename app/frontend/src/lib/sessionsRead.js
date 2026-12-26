export const sessionsUrl = (scope, all) => {
  const query = new URLSearchParams({ ...scope, ...(all ? { all: '1' } : {}) });
  return `/api/inspire/sessions?${query}`;
};

export async function readSessionsShortThenFull(read, scope) {
  await read(sessionsUrl(scope, false), false);
  return read(sessionsUrl(scope, true), true);
}
