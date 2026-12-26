import { samplesCopyNotice, samplesCopyOffers } from '../lib/implementWizard.js';

export default function SamplesCopyMessage({ tables, step, copies }) {
  const notice = samplesCopyNotice(copies);
  if (notice) return <p data-samples-copy-notice="" className="text-xs text-text-secondary">{notice}</p>;
  return samplesCopyOffers(tables, step).map((o) => (
    <p key={o.offer} data-samples-copy-offer="" data-step={o.step} className="text-xs text-text-secondary">{o.offer}</p>
  ));
}
