// c36 (REQ-797): when Databricks would not take the request from Inspire, the exact steps to do it on its Permissions page.
import { splitTechnical } from '../lib/plainText';

export default function RequestSteps({ name, reason }) {
  const why = String(reason || '').trim();
  return (
    <div data-request-steps="" className="rounded-md bg-warning-bg p-3 text-sm text-text-primary space-y-1">
      <p>{`Databricks would not take the request from Inspire${why ? ` (${splitTechnical(why).plain.replace(/\.$/, '')})` : ''}. Do it on the Databricks page:`}</p>
      <ol data-permission-steps-list="" className="ms-5 list-decimal space-y-0.5">
        <li>Click <b>Open the Permissions page</b>. It opens <code>{name}</code> on the Permissions tab in a new browser tab.</li>
        <li>On that page click <b>Request permission</b>.</li>
        <li>Pick <b>SELECT</b> (or the privilege needed) and click <b>Request</b>.</li>
        <li>Come back to this tab and click <b>Try again</b>.</li>
      </ol>
    </div>
  );
}
