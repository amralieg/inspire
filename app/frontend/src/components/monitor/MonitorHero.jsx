import { Activity, ExternalLink, Loader2 } from 'lucide-react';
import PageHeader from '../ui/PageHeader';
import Button from '../ui/Button';

// REQ-511 Monitor C: the hero holds the page header, the run stepper and the status card (children), the screen's actions as visible buttons (REQ-1546: no More menu), and at most one primary.
// state is running | done | failed | stopped | offline; primary is { label, onClick, busy } or null.
export default function MonitorHero({ state, title = 'Monitor', subtitle, primary, secondary = null, menuItems, jobRunUrl = '', children }) {
  return (
    <section data-monitor-hero="" data-state={state} aria-label="This run" className="mb-6">
      {/* PageHeader renders a <header>, which the REQ-510 probes treat as chrome, so the primary and More sit beside it, not inside it. REQ-1543: the title is the run name. */}
      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        <PageHeader title={title} icon={Activity} subtitle={subtitle} className="min-w-[calc(100%-22rem)] flex-1" />
        <div className="flex max-w-full flex-wrap items-center gap-2">
          {jobRunUrl && (
            <a data-variant="secondary" href={jobRunUrl} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-md border border-border bg-surface px-3.5 py-2 text-sm font-semibold text-text-primary transition-colors hover:bg-bg-subtle glow-focus">
              <ExternalLink size={14} aria-hidden="true" />Open Job Run
            </a>
          )}
          {menuItems.map((item) => (
            <Button key={item.label} variant="secondary" data-variant="secondary" data-monitor-action="" aria-busy={item.busy || undefined} disabled={item.busy || undefined} onClick={item.onSelect}>{item.label}</Button>
          ))}
          {secondary && <Button variant="danger" data-variant="danger" onClick={secondary.onClick}>{secondary.label}</Button>}
          {primary && (
            <Button data-variant="primary" onClick={primary.onClick} disabled={primary.busy} className="px-4">
              {primary.busy && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
              {primary.label}
            </Button>
          )}
        </div>
      </div>
      {children}
    </section>
  );
}
