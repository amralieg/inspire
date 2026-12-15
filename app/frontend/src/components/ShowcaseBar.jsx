import { ArrowRight, Eye, LayoutDashboard, X } from 'lucide-react';
import OptionCards from './OptionCards';
import { SHOWCASE_NOTE } from '../lib/showcase';

export default function ShowcaseBar({ showcase, showcases = [], onSwitch, onGetStarted, onLeave }) {
  const others = onSwitch && showcases.length > 1;
  return (
    <section role="region" aria-label="Demo" className="border-b border-border bg-info-bg/60">
      <div className="w-full px-6 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-info/15 px-2.5 py-0.5 text-caption font-semibold text-info-fg">
          <Eye size={14} aria-hidden="true" />
          Demo{showcase.build ? ` ${showcase.build}` : ''}
        </span>
        <p className="flex-1 min-w-[16rem] text-xs text-text-secondary leading-relaxed">
          <span className="font-semibold text-text-primary">{showcase.title}</span>
          {showcase.summary ? <span>. {showcase.summary}</span> : null}
          <span className="block">{SHOWCASE_NOTE}</span>
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onGetStarted}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary-solid px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-solid-hover transition-smooth"
          >
            Get Started
            <ArrowRight size={14} aria-hidden="true" />
          </button>
          <button data-variant="secondary"
            type="button"
            onClick={onLeave}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary transition-smooth"
          >
            <X size={14} aria-hidden="true" />
            Leave demo
          </button>
        </div>
        {others && (
          <OptionCards
            label="Choose a demo"
            data-showcase-switch=""
            className="basis-full"
            columns={Math.min(showcases.length, 5)}
            value={showcase.id}
            options={showcases.map((s) => ({ id: s.id, label: s.title, icon: LayoutDashboard }))}
            onChange={(id) => {
              const next = showcases.find((s) => s.id === id);
              if (next && next.id !== showcase.id) onSwitch(next);
            }}
          />
        )}
      </div>
    </section>
  );
}
