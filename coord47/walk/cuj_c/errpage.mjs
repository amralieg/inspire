// True when the opened page is an error/login wall, not a working page that merely mentions the words.
// (b196: bare /permission/ matched the Genie blurb "with your permissions" and made phone open_app AMBER.)
export const ERROR_PAGE_RE = /\b(page|app|resource) (is )?(not found|does not exist)\b|^\W*(404\b|not found\b)|\bno access\b|\b(do not|don't) have (access|permission)|\bpermission denied\b|\baccess denied\b|\b(sign|log) in (to|with|required)\b|^\W*(sign|log) in\b/i;
export const looksLikeErrorPage = (body) => ERROR_PAGE_RE.test(String(body || ''));
