# fixchip403c (REQ-403 chip; C94-GENIE-TABLELIST-GATE)

Root cause: the tests under tests/unit rely on conftest.py's autouse fixture `viewer_gate_is_tested_elsewhere` to switch Shell.viewer_gate off. A run that does not load conftest.py (the review's serverless run; reproduced here with `pytest --noconftest`) leaves the SEC-02 gate on, and it answers 403 "This App does not list the tables it reads" on every route of an agent_shell(). The gate is correct (an App with no `sources` fails closed, tested by tests/test_sec02_at1_inside_gate.py); the shared fixture was missing it.
Fix: v211 `agent_shell` (the one fixture f12 and v211 both use) sets `s.viewer_gate` off on its own Shell. Closing grep: `agent_shell(` is the only Shell builder in f12 and v211; no other caller of the 403 text in app/agent/agent besides shell_core.py:3232.
Minor: `raise genie_refusal(error) from error` (2 sites) now `raise genie_refusal(error)`; closing grep shows no `genie_refusal(...) from` left. New test test_a_genie_refusal_is_raised_without_chaining_the_error_to_itself fails before (cause is the error itself), passes after.
Notebook: embed write/check, gen_notebooks, bundle regenerated; both notebook copies identical (5,900,963 bytes); cells parse; noCompanyNames 9/9.

Counts (pytest --noconftest, f12+v211, 54 tests after adding one): before 28 failed / 25 passed (3 of 13 f12 failing, v211 related test failing); after 0 failed / 54 passed. With conftest: 54 passed.
Credentials-denial test: fails against the pre-fix shell_core.py (0bbfced8b^) with the gate off, passes on the fix. test_sec02_at1_inside_gate.py passes.

DONE 8921cadaf
