export const INSPIRE_ISSUES_URL = 'https://github.com/amralieg/inspire/issues';
export const INSPIRE_NEW_ISSUE_URL = `${INSPIRE_ISSUES_URL}/new`;
export const ISSUE_URL_MAX = 6000;
export const ISSUE_BODY_CUT = 'Paste the copied report here (it was too long for the link).';
const issueLink = (title, body) => `${INSPIRE_NEW_ISSUE_URL}?${new URLSearchParams({ title, body }).toString()}`;
export const newIssueUrl = (issue) => {
  if (!issue?.title && !issue?.body) return INSPIRE_NEW_ISSUE_URL;
  const title = String(issue.title || '');
  const body = String(issue.body || '');
  if (issueLink(title, body).length <= ISSUE_URL_MAX) return issueLink(title, body);
  let lo = 0;
  let hi = body.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (issueLink(title, `${body.slice(0, mid)}\n\n${ISSUE_BODY_CUT}`).length <= ISSUE_URL_MAX) lo = mid; else hi = mid - 1;
  }
  return issueLink(title, `${body.slice(0, lo)}\n\n${ISSUE_BODY_CUT}`);
};
export const REPORT_ISSUE_NOTE = 'This report is already copied. It holds the technical facts of the failure and no URLs, emails, names, paths or tokens. Open GitHub, then paste it into the issue.';
