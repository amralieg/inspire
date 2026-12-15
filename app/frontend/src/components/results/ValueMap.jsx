import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { displayId, ucPartOf } from '../../../../shared/useCaseId.mjs';
import { TIERS, TIER_PW, TIER_RADII, tierPlot } from '../../../../shared/useCaseTier.mjs';
import { factsOfUseCases } from '../../lib/docgen/designs/ucCharts.js';
import { axisTicks, bubbleRadius, hitRadius, measureLabel, placeTags } from '../../lib/valueMapTags';
import { runValueTotal } from '../../lib/runValueTotal';
import { docValuesOf } from '../../lib/docgen/docValues';
import { stakeShort } from '../../lib/targetKpi';
import { inspireScoreFromUc, nameOfUseCase, trackingIdOf } from '../../lib/useCaseFields';

// No chart palette in index.css, so the domains take a fixed ordered list of semantic tokens, each at least 3:1 on the surface in both themes.
const COLORS = ['primary', 'info-fg', 'success-fg', 'warning-fg', 'neutral', 'info'].map((t) => `var(--color-${t})`);
const AXIS = 'var(--color-text-secondary)';
const W_MAX = 900, L = 84, R = 24, T = 24, B = 56, FLOOR = 24;

const money = (amount, currency) => stakeShort(amount, { kind: 'money', unit: currency || 'USD' });

/** REQ-511: the value map. x = Inspire score, y = yearly value, size = yearly value, colour = domain. Plain SVG, no chart library. */
export default function ValueMap({ useCases, valueTotals, openUseCase, onRunValueRow }) {
  const [hidden, setHidden] = useState(null);
  const [tip, setTip] = useState(null);
  const svgRef = useRef(null);
  const tipTextRef = useRef(null);
  const [tipText, setTipText] = useState(0); // REQ-812: the tip's measured text width, so the box is as wide as its text
  const [box, setBox] = useState(W_MAX);
  const [family, setFamily] = useState(''); // REQ-812: the font the tags are drawn in (the svg inherits the page's), read after mount: render never touches the DOM, so the chart also renders off-browser
  useLayoutEffect(() => { if (svgRef.current) setFamily(getComputedStyle(svgRef.current).fontFamily); }, []);
  // Narrow screens lay the chart out in real pixels (viewBox = container width) so the 12px labels stay 12px; desktop keeps the 900x380 viewBox.
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return undefined;
    const read = () => setBox(Math.round(el.getBoundingClientRect().width) || W_MAX);
    read();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const total = runValueTotal(valueTotals); // REQ-530: the same total the header and the Executive summary read
  const W = Math.min(W_MAX, Math.max(280, box)), H = box < W_MAX ? 280 : 380;
  const PLOT_W = W - L - R, PLOT_H = H - T - B;
  const { points, domains, maxValue, plot } = useMemo(() => {
    const names = [];
    const facts = factsOfUseCases(useCases, docValuesOf({ totals: valueTotals })); // REQ-812: the same facts and axes as the tier badge and filter
    const plot = tierPlot(facts);
    const rows = (useCases || []).map((uc, i) => {
      const id = trackingIdOf(uc);
      const e = valueTotals?.use_cases?.[id];
      const amount = e && e.status !== 'none' && Number(e.amount) > 0 ? Number(e.amount) : null;
      const domain = uc._domain || 'Other';
      if (!names.includes(domain)) names.push(domain);
      return { uc, id, no: displayId(String(uc?.No ?? id ?? '')), name: nameOfUseCase(uc), score: inspireScoreFromUc(uc) ?? 0, amount, currency: e?.currency || 'USD', domain, yv: plot.yOf(facts[i]) };
    });
    return { points: rows, domains: names, maxValue: Math.max(0, ...rows.map((r) => r.amount || 0)), plot };
  }, [useCases, valueTotals]);

  // REQ-812: x and y use the tier plot's normalisers (0..1 over the run's scores and values), so a bubble sits in the band of its own tier.
  const x = (s) => L + Math.min(1, Math.max(0, plot.nx(s))) * PLOT_W;
  const floorY = T + PLOT_H - 6;
  const y = (a) => (a == null ? floorY : T + PLOT_H - FLOOR - Math.min(1, Math.max(0, plot.ny(a))) * (PLOT_H - FLOOR));
  const colorOf = (d) => COLORS[domains.indexOf(d) % COLORS.length];
  const visible = points.filter((p) => hidden == null || p.domain === hidden);
  const go = (p) => (p.amount != null ? openUseCase?.(p.uc) : onRunValueRow?.(p.id));
  const label = (p) => `${p.name}, ${p.amount != null ? `${money(p.amount, p.currency)} a year` : 'No value yet'}, score ${Number(p.score.toFixed(1))}, domain ${p.domain}`; // the domain color is never the only signal (W65)
  // REQ-809/810/812/813: every circle carries its UC part (AI001UC025 -> UC025), 12px bold, beside the bubble: above, below, right, then left, the first spot clear of earlier labels, bubbles and the plot edge.
  const tags = placeTags(visible.map((p) => ({ no: p.no, t: ucPartOf(p.no), w: measureLabel(ucPartOf(p.no), family), cx: x(p.score), cy: y(p.yv), r: bubbleRadius(p.amount, maxValue) })), W, H, { leaders: true });
  const tipP = tip && visible.find((p) => p.no === tip);
  useLayoutEffect(() => { setTipText(tipP && tipTextRef.current ? tipTextRef.current.getBBox().width : 0); }, [tipP, W]);

  return (
    <section role="region" aria-label="Value map" data-value-map="" className="bg-surface border border-border/70 rounded-xl p-4 mb-4 shadow-elevated">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <h2 className="text-caption font-semibold uppercase tracking-[0.18em] text-db-red-fg">Value map</h2>
        {total && <p data-map-total="" className="text-sm text-text-secondary">{money(total.amount, total.currency)} a year from {total.n} use {total.n === 1 ? 'case' : 'cases'}</p>}
        <div role="group" aria-label="Domains" className="flex flex-wrap gap-2">
          {domains.map((d) => (
            <button data-variant="secondary" key={d} type="button" dir="auto" aria-pressed={hidden === d} onClick={() => setHidden(hidden === d ? null : d)}
              title={hidden === d ? 'Show every domain' : `Show only ${d}`}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-smooth ${hidden === d ? 'border-db-red/40 bg-db-red-50' : 'border-border bg-surface hover:border-db-red/25'}`}>
              <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: colorOf(d) }} />
              {d} ({points.filter((p) => p.domain === d).length})
            </button>
          ))}
        </div>
      </div>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block', maxHeight: 520 }} role="group" aria-label="go/inspire score against yearly value">
        {/* REQ-812/813/813a: dashed superellipse tier curves from the bottom-left corner (the shared tier shape) and the tier names down the left axis, Invest on top. */}
        {TIER_RADII.map((r) => {
          const base = T + PLOT_H - FLOOR; const q = [];
          for (let i = 0; i <= 48; i += 1) { const t = (i / 48) * Math.PI / 2; q.push(`${(L + r * Math.cos(t) ** (2 / TIER_PW) * PLOT_W).toFixed(1)} ${(base - r * Math.sin(t) ** (2 / TIER_PW) * (base - T)).toFixed(1)}`); }
          return <path key={r} data-tier-curve="" d={`M${q.join(' L')}`} fill="none" stroke="var(--color-border-strong)" strokeWidth="1.5" strokeDasharray="6 5" strokeLinecap="round" />;
        })}
        {[...TIERS].reverse().map((n, k) => {
          const i = 3 - k; const lo = i ? TIER_RADII[i - 1] : 0; const hi = i < 3 ? TIER_RADII[i] : 1;
          return <text key={n} x={L + 6} y={T + PLOT_H - FLOOR - ((lo + hi) / 2) * (PLOT_H - FLOOR) + 4} fontSize="12" fill={AXIS}>{n}</text>;
        })}
        <rect x={x(7)} y={T} width={x(10) - x(7)} height={y(maxValue * 0.5) - T} fill="var(--color-success)" fillOpacity="0.08" stroke="var(--color-success)" strokeDasharray="4 4" />
        <text x={Math.min(x(7) + 8, W - R - 68)} y={T - 10} fontSize="12" fill="var(--color-success-fg)">Build first</text>
        <line x1={L} x2={W - R} y1={floorY + 10} y2={floorY + 10} stroke="var(--color-border-strong)" strokeDasharray="3 3" />
        <text x={L - 16} y={floorY + 14} fontSize="12" textAnchor="end" fill={AXIS}>No value</text>
        <line x1={L} x2={L} y1={T} y2={H - B} stroke="var(--color-border-strong)" />
        {axisTicks(plot, PLOT_W).map((s) => <text key={s} x={x(s)} y={H - B + 32} fontSize="12" textAnchor="middle" fill={AXIS}>{s}</text>)}
        <text x={L + PLOT_W / 2} y={H - 6} fontSize="12" textAnchor="middle" fill={AXIS}>go/inspire score</text>
        {maxValue > 0 && [0.5, 1].map((f) => <text key={f} x={L - 8} y={y(maxValue * f) + 4} fontSize="12" textAnchor="end" fill={AXIS}>{money(maxValue * f)}</text>)}
        <text transform={`translate(14 ${T + PLOT_H / 2}) rotate(-90)`} fontSize="12" textAnchor="middle" fill={AXIS}>Yearly value</text>
        {visible.map((p, i) => {
          const r = bubbleRadius(p.amount, maxValue); // drawn radius: area proportional to value; results#15 24 px hit area via the transparent circle
          const c = colorOf(p.domain);
          const act = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(p); } };
          return (
            <g key={`${p.id || p.no}:${i}`} onMouseEnter={() => setTip(p.no)} onMouseLeave={() => setTip(null)} onFocus={() => setTip(p.no)} onBlur={() => setTip(null)} onClick={() => go(p)} onKeyDown={act} style={{ cursor: 'pointer' }}>
              <circle data-map-point="" data-use-case-no={p.no} data-valued={p.amount != null ? 'true' : 'false'}
                role="button" tabIndex={0} aria-label={label(p)} cx={x(p.score)} cy={y(p.yv)} r={hitRadius(r)} fill="transparent" stroke="none"
                className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" />
              <circle data-map-bubble={p.no} cx={x(p.score)} cy={y(p.yv)} r={r} pointerEvents="none"
                fill={p.amount != null ? c : 'transparent'} fillOpacity={p.amount != null ? 0.75 : 0} stroke={c} strokeWidth="2" />
            </g>
          );
        })}
        {tags.filter((g) => g.line).map((g, i) => <line key={`${g.no}:l${i}`} data-map-leader={g.no} x1={g.line[0]} y1={g.line[1]} x2={g.line[2]} y2={g.line[3]} stroke="var(--color-text-secondary)" strokeWidth="1" pointerEvents="none" />)}
        {tags.map((g, i) => <text key={`${g.no}:${i}`} data-map-label={g.no} x={g.x} y={g.y} fontSize="12" fontWeight="700" textAnchor="middle" fill="var(--color-text-primary)" pointerEvents="none">{g.t}</text>)}
        {tipP && (() => {
          // REQ-812: the box is its measured text plus padding (the character guess cut long tips), clamped inside the plot on every side; a tip that cannot fit above its point flips below it.
          const room = PLOT_W, fit = Math.min(tipText, room - 14);
          const tw = (fit || Math.min(room, 14 + label(tipP).length * 7)) + 14;
          const tx = Math.min(L + PLOT_W - tw, Math.max(L, x(tipP.score) - tw / 2));
          const above = y(tipP.yv) - 44, below = y(tipP.yv) + 18;
          const ty = Math.min(T + PLOT_H - 26, Math.max(2, above >= 2 ? above : below));
          return (
            <g pointerEvents="none">
              <rect x={tx} y={ty} width={tw} height="26" rx="6" fill="var(--color-text-primary)" />
              <text ref={tipTextRef} x={tx + 7} y={ty + 17} fontSize="12" fill="var(--color-surface)" {...(tipText > room - 14 ? { textLength: fit, lengthAdjust: 'spacingAndGlyphs' } : {})}>{label(tipP)}</text>
            </g>
          );
        })()}
      </svg>
    </section>
  );
}
