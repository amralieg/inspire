// A 4xx/5xx line names the status, method, path and the first 200 characters of the body, so a 400 states its reason (REQ-1011).
export function badResponseLine(status, method, path, body) {
  const why = String(body || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  return `${status} ${method} ${path}${why ? ` :: ${why}` : ''}`;
}
