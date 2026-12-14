import { AlertTriangle } from 'lucide-react';
import { PlainMessage } from './TechnicalDetails';
export default function FileProblem({ text, onDismiss, className = '' }) {
  return (
    <div role="alert" data-file-problem="" className={`flex items-start gap-2 rounded-lg border border-error/30 bg-error-bg px-3 py-2 text-xs text-error-fg ${className}`}>
      <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden />
      <div dir="auto" className="min-w-0 flex-1 break-words"><PlainMessage text={text} as="span" /></div>
      <button data-variant="secondary" type="button" aria-label="Dismiss" onClick={onDismiss} className="shrink-0 font-bold hover:opacity-80">&times;</button>
    </div>
  );
}
