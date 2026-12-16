# trace1234 (REQ-1234, REQ-585 R9)

Cause (hypothesis, proven by a UI test, not yet seen live): apiClient.js fetchRenewing reloads the whole page when a read gets two 401s (once a minute). The Start wizard is ChoosePage state (wizardOpen), so the reload removes it and the page returns to Home at #/start; the in-flight POST /api/run/check ends net::ERR_ABORTED. This matches every symptom of the walk (wizard gone, Home at #/start, ERR_ABORTED, click timeout). Not harness: the walk script only clicks Next.
Not proven live: no 401 or reload was recorded in the walk run; the walk had no listener for page load events.
Fix: ChoosePage opens the wizard again when it was open at a sign-in reload (sessionStorage flag, honoured for 15 s after the reload stamp); the draft already restores from storage. Sites: one reload site (apiClient.js fetchRenewing), one wizard owner (ChoosePage.jsx); closing grep: `grep -rn "location.reload" src` shows ImplementPage (user button) and apiClient only.
Test: app/frontend/test/ui/signInReloadWizard.ui.test.mjs fails on dev (wizard gone after the reload), passes with the fix. buildSignIn66 and w45AccessStates (4 tests) pass; noCompanyNames 9/9; notebooks cmp equal, bundle no diff; npm run build ok (dist committed).
Lines: src +11 -1 (apiClient.js +8, ChoosePage.jsx +3 -1), tests +28 -0.
Proof walk: not submitted. Next: a walk that logs page 'load' events and 401s at the tree step, on a build with this fix.

R9 BLOCKED fix and fail-first test on fix/c91_trace1234; cause shown by test only, no live walk
BLOCKED live proof not run; fix and test pushed on fix/c91_trace1234
