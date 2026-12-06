// c36 (REQ-797): when Databricks would not take the request from Inspire, the exact steps to do it on its Permissions page.
import { splitTechnical } from '../lib/plainText';
import { requestStepLines } from '../lib/accessRequestText';

export default function RequestSteps({ name, reason }) {
  const why = String(reason || '').trim();
  return (
    <div data-request-steps="" className="rounded-md bg-warning-bg p-3 text-sm text-text-primary space-y-1">
      <p>{`Databricks would not take the request from go/inspire${why ? ` (${splitTechnical(why).plain.replace(/\.$/, '')})` : ''}. Do it on the Databricks page:`}</p>
      <ol data-permission-steps-list="" className="ms-5 list-decimal space-y-0.5">
        {requestStepLines(name).map((line) => <li key={line}>{line}</li>)}
      </ol>
    </div>
  );
}
