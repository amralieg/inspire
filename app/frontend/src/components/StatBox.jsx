import GlassCard from './GlassCard';
import { metricStyle } from '../lib/metricStyle';
import ValueInfo from './ValueInfo';

// REQ-630/631: the one stat box (icon tile, uppercase label, figure, one-line context). `metric` (score | value | saved) sets its colour and icon.
// A missing figure (null) shows a dash and the reason in `context`; the box never disappears.
export default function StatBox({ label, value, icon, context, metric, size, renderValue, hooks, figureHooks }) {
  const s = metricStyle(metric === 'value' ? 'runValue' : metric); // StatBox is a Runs-page box: its value is the pink run tint
  const Icon = s.icon || icon;
  const shown = renderValue != null ? renderValue : value === null || value === undefined ? '-' : value;
  return (
    <GlassCard tilt className={`p-4 ${s.box}`} data-stat={label} {...hooks} {...(metric ? { 'data-metric': metric } : {})}>
      <div className="flex items-center gap-2 mb-1.5">
        <div className={`flex h-5 w-5 items-center justify-center rounded-md ring-1 ring-inset ${s.tile}`}>
          {Icon && <Icon size={14} className={metric ? s.fg : 'text-db-red-fg'} />}
        </div>
        <span className="min-w-0 text-caption font-semibold uppercase tracking-[0.18em] text-text-tertiary">{label}</span>
      </div>
      <div data-stat-value="" {...figureHooks} className={`${size === 'lg' ? 'text-[28px] font-extrabold' : 'text-2xl font-bold'} tabular-nums tracking-tight ${s.fg}`}>{shown}{metric === 'value' && value !== null && value !== undefined && <ValueInfo />}</div>
      {context && <div className="mt-0.5 text-caption text-text-secondary">{context}</div>}
    </GlassCard>
  );
}
