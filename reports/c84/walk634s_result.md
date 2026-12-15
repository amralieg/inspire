# walk634s (REQ-634 dashboard part)
Build gap: shared App inspire-c82-walk527 serves b71a83a (build-info.json), older than a35464e58; no install of a35464e58 and no fresh MVP in this budget (REQ-1088). The walk used the existing published generated dashboard AI002UC002 (earlier MVP, older App).
New: app/scripts/live_walk/walk634dash.mjs + test/walk634dash.test.mjs (8 dry-run tests pass).
Run 929222193591146 (my-gcp serverless): the job ended INTERNAL_ERROR only because the walk exited red (rc=1); the browser ran and both rows are red for a harness reason, not a dashboard verdict: the walk sends the service-principal bearer on every request, the workspace UI answers 401 and the UI-asset CDN blocks the bearer header by CORS (react-dom script blocked), so the page rendered empty (235 and 323 console errors).
Resubmit not done: it would fail the same way (not a platform error). Needs a browser session on the workspace host (user login or a cookie session), or a walk that sends the bearer only to the App host.
Not worked on: a35464e58 install, fresh MVP, generated App and Genie parts, filters, alert.
Created resources: none left (c84walks folder deleted).

REQ-634-dash_desktop BLOCKED 1440x900 harness cannot authenticate to the workspace UI (401 + CORS), run 929222193591146, shots/REQ-634-dash_desktop.png was an empty page
REQ-634-dash_laptop BLOCKED 1280x800 same cause, run 929222193591146
BLOCKED dashboard UI needs workspace-session auth; bearer-only walk renders an empty page
