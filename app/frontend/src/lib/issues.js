export const INSPIRE_ISSUES_URL = 'https://github.com/amralieg/inspire/issues';
export const INSPIRE_NEW_ISSUE_URL = `${INSPIRE_ISSUES_URL}/new`;
export const newIssueUrl = (issue) => (issue?.title || issue?.body
  ? `${INSPIRE_NEW_ISSUE_URL}?${new URLSearchParams({ title: String(issue.title || ''), body: String(issue.body || '') }).toString()}`
  : INSPIRE_NEW_ISSUE_URL);
export const REPORT_ISSUE_NOTE = 'This report is already copied. It holds the technical facts of the failure and no URLs, emails, names, paths or tokens. Open GitHub, then paste it into the issue.';
