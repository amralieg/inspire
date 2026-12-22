export const TITLE_CLASS = 'break-words text-lg font-bold text-text-primary';
export const HEADER_ACTIONS = 'flex w-full flex-wrap items-center justify-start gap-1.5 [&>*]:shrink-0 [&>*]:whitespace-nowrap';
export function headerPlace({ domain, subdomain, version } = {}) {
  const place = [domain, subdomain].filter(Boolean).join(' › ');
  const v = version != null && version !== '' ? `v${version}` : '';
  return [place, v].filter(Boolean).join(' · ');
}
