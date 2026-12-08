import { TIER_FG_TOKENS } from '../lib/tierBadgeColor.js';
import { TIERS } from '../../../shared/useCaseTier.mjs';

// REQ-815: a use case's tier (Invest, Plan, Explore, Investigate), text from a theme token so it reads at 4.5:1 in both themes.
export default function TierBadge({ tier }) {
  if (!tier) return null;
  return (
    <span data-tier-badge={tier} title={`Tier: ${tier}`} className="inline-flex items-center text-caption px-2 py-0.5 rounded-full border font-semibold leading-none shrink-0"
      style={{ color: `var(${TIER_FG_TOKENS[TIERS.indexOf(tier)]})`, borderColor: 'currentColor', background: 'color-mix(in srgb, currentColor 10%, transparent)' }}>
      {tier}
    </span>
  );
}
