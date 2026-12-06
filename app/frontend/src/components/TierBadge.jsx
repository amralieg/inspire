import { tierColors } from '../lib/docgen/designs/ucCharts.js';
import { TIERS } from '../../../shared/useCaseTier.mjs';

// REQ-815: a use case's tier (Invest, Plan, Explore, Investigate), coloured like its bubble on the priority chart.
export default function TierBadge({ tier }) {
  if (!tier) return null;
  return (
    <span data-tier-badge={tier} title={`Tier: ${tier}`} className="inline-flex items-center text-caption px-2 py-0.5 rounded-full border font-semibold leading-none shrink-0"
      style={{ color: tierColors()[TIERS.indexOf(tier)], borderColor: 'currentColor', background: 'color-mix(in srgb, currentColor 10%, transparent)' }}>
      {tier}
    </span>
  );
}
