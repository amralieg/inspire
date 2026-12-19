// REQ-330: the served page must load the built asset (the hash the brief names); no --hash given is a failure, never a pass.
export function checkHash(html, want) {
  const served = [...new Set(String(html || '').match(/index-[\w-]+\.js/g) || [])];
  if (!want) return { served, failures: ['no --hash given: the served asset cannot be compared with the build'] };
  return { served, failures: served.includes(want) ? [] : [`served ${served.join(',') || '(none)'} want ${want}`] };
}
