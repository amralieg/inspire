# W06 brief: harder probes on three finished worker lanes (read-only verification)
Base SHA: 0f56927b82b24b11c1c7f0fc4a63298e12ea3f3b (it contains the squashed work of scratch/w02-security, scratch/w03-authz, scratch/w04-a11y). Branch: scratch/w06-verify.
For each lane, re-run its new tests locally (W_SETUP limits) and then try ONE harder probe that the original tests do not cover, as a NEW test file under the same test folder (name it c44Probe*). Report each probe PASS (no defect) or FOUND (failing test + file:line suspect; do not fix app code).
- w02 security (app/agent/tests/unit/w02_security_test.py, app/backend/test/w02Security.test.js, app/frontend/test/w02HostileModelOutput.test.mjs): e.g. identifiers with newline/NUL/very long unicode through the same builders; model text with XML entities and RTL overrides in DOCX/XLSX.
- w03 authz (app/backend/test/c44AuthzMatrix.test.js): prove it fails when a policy rule is weakened (temporarily edit app/backend/lib/routePolicy.js locally, run, then REVERT; never commit the edit), and add a probe for header case variants of the forwarded identity.
- w04 a11y (app/frontend/test/ui/c44A11y.ui.test.mjs): extend to wizard steps 3 to 5 (Classify, Links, Domains) and the docs dialog later pages.
Commit only the new probe test files ("test: W06 harder probes"), push, report with fail/pass raw lines per probe.
