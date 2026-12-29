import { CircleHelp } from 'lucide-react';

export default function HelpTip({ text }) {
  if (!text) return null;
  return (
    <button type="button" data-help-tip="" aria-label={text} title={text} className="inline-flex shrink-0 align-middle text-text-secondary hover:text-text-primary">
      <CircleHelp size={14} aria-hidden="true" />
    </button>
  );
}
