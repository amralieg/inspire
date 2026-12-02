import { iconFor } from '../lib/iconWords';
import { ICON_COMPONENTS } from '../lib/iconComponents';

// GI-5 (REQ-626): the one icon of a domain or label; the same name resolves to the same icon in every export.
export default function DomainIcon({ domain, size = 14, className = 'text-text-tertiary' }) {
  const name = iconFor(domain);
  const Icon = ICON_COMPONENTS[name] || ICON_COMPONENTS.sparkles;
  return <Icon size={size} aria-hidden data-domain-icon={name} className={`shrink-0 ${className}`} />;
}
