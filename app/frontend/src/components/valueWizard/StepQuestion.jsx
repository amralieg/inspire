// REQ-652: every wizard page opens with one plain question, a short explainer and an example (copy is industry-agnostic).
export default function StepQuestion({ question, explainer, example }) {
  return (
    <div>
      <p data-step-question="" className="text-base font-bold text-text-primary">{question}</p>
      <p className="text-sm text-text-secondary"><span data-step-explainer="">{explainer}</span> <span data-step-example="">{`For example: ${example}`}</span></p>
    </div>
  );
}
