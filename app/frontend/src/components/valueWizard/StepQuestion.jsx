// REQ-652: every wizard page opens with one plain question, a short explainer and an example (copy is industry-agnostic).
export default function StepQuestion({ question, explainer, example, children, compact = false }) {
  return (
    <div className={compact ? 'flex flex-wrap items-baseline gap-x-3' : 'space-y-0.5'}>
      <p data-step-question="" className="text-base font-bold text-text-primary">{question}</p>
      <p data-step-explainer="" className="text-sm text-text-secondary">{explainer}{children}</p>
      <p data-step-example="" className="text-sm text-text-secondary">{`For example: ${example}`}</p>
    </div>
  );
}
