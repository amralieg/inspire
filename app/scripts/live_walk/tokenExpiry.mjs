// The walk's bearer token is fixed for the whole serverless job and expires after about an hour. Once it does, the App redirects every
// page to the workspace login; a wait loop that reads that page polls a login screen until its own deadline (wdreq214r2: 90 min, run 283167936491090).
export function tokenExpiredProblem(url) {
  return /\/login\.html|\/oidc\/oauth2\//.test(String(url || ''))
    ? 'the App redirected to the workspace login: the walk token expired; resubmit the walk (without --wait if Discover already finished)'
    : '';
}
