// Monitor job-line labels. A finished Discover job reads "Finished" (REQ-425); Failed, Cancelled, Timed out never pass.
export const jobSucceeded = (label) => /^(Succe|Terminated|Finished)/i.test(String(label || '').trim());
