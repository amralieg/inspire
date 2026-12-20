# Review c124f5c (REQ-1534) code head f98f4c1493, result head a006ad7eea

Verdict: CHANGES (1 High open; everything else is closed or Low)

## Round-2 findings (review_c124f5b)
1. High, a refused submit is uninstalled: CLOSED. walk1469.mjs:38 and lifecycle.mjs:39 record the target only through guard.noteAnswer on a 2xx answer; rowwalk.mjs:72 uses guard.watchPage, which records on a 2xx 'response' only (submitGuard.mjs:45-48). Tests: "only a 2xx submit answer is recorded" and "walk1469: a refused submit (403, 409) never uninstalls".
2. Medium, a failed uninstall is only logged: CLOSED. submitGuard.mjs:57-62 appends the target to the per-user leak ledger once, counts it, exitCode() makes exit non-zero; `node submitGuard.mjs --retry` exists. Test covers ledger, exit code and retry.
3. Medium, WAITING uninstalls a running build: CLOSED as asked (walk1469.mjs:44 guard.done before return 2). The follow-up it relies on raises new finding 1.
4. Medium, sweep children inherit SIG_IGN and have no timeout: CLOSED. owned_cleanup.py cli(): timeout 120 s, preexec_fn restores SIG_DFL, a timeout raises so the row stays. Two tests.
5. Low, killed waiter cancels the installer job: CLOSED by decision D-C124F5C-1 (accepted: the next install redeploys, no App is deleted).
6. Low, silent failed cancel in deploy: CLOSED. deploy-inspire-full.sh:81 prints to stderr. Test.
7. Low, pid stamps: CLOSED. run_assets() adds uuid4().hex[:8] (covers rc_install, discover_ab_run, serverless_ci main). Test.
8. Low, tests write the real ledger: CLOSED. PrivateLedger base patches run_ledger.
9. Low, signal between submit and register: CLOSED. serverless_ci.submit holds TERM/INT from the POST to register (RunAssets.submitting); register() de-duplicates rows; deploy writes the answer to RUN_ANSWER first. Two tests.

## Tests (run here, Linux worker; pytest missing, so unittest)
- test_req1534_run_cleanup: 7a618da8af with the new test file 5 FAIL + 2 ERROR of 15; f98f4c1493 15/15 OK.
- submitGuard.test.mjs: 7a618da8af 4 fail of 8; f98f4c1493 8/8.
- test_owned_cleanup (unittest): f98f4c1493 OK.
- Fail-first: 11 of 11 new tests (7 Python, 4 node) fail before and pass after. Confirmed.

## D-C124F5C-2: APPROVE-D
The gate test's fake submit now takes (args, a, assets=None, key=str) and registers its run like the real submit. The only removed test lines are the old one-line fake and two class bases (unittest.TestCase -> PrivateLedger). No assertion, threshold or expected value changed.

## New findings
1. High, walk1469.mjs:35-36 + :56-61 (R03_cleanup). `--read-only` is documented as "no submit, only read status" (line 4), yet once the version is ready and --keep is absent, it posts the uninstall. It never checks that this walk, or the WAITING walk it follows, built the version. Failing scenario: run B runs `walk1469 --read-only --session S --uc U` to read a version run A built and is still using. Run B uninstalls run A's version, which REQ-1534 forbids ("a walk must never uninstall another run's version"). The WAITING handoff (walk1469.mjs:44) now depends on this path. The handoff exists only in memory: if the follow-up is never run, crashes before R03, or the build ends "failed", the version leaks with no record. Fix: on WAITING, append the target to a handoff ledger (the leak ledger works). In --read-only, uninstall only a target found in that ledger, and remove it there once uninstalled. Otherwise mark R03 NOT-RUN. Test: a read-only run on a session not in the ledger posts no uninstall; one listed after WAITING does.
2. Low, owned_cleanup.py:185-194 + serverless_ci.py:125,145. submitting() blocks TERM/INT around api.post, and Cli runs `databricks` with no timeout. A hung submit POST holds TERM for as long as it hangs, and the child inherits the blocked mask. Failing scenario: a network stall during runs/submit means TERM is ignored and only KILL works, which runs no sweep. Fix: give Cli.post a timeout, e.g. reuse owned_cleanup.cli or CLI_TIMEOUT_S.
3. Low, submitGuard.mjs:92-100. retryLedger reads, then rewrites the ledger without a lock. A walk that appends a failed uninstall during a retry loses that line. Fix: rename the ledger to a private file before retrying, or take a lock the same way owned_cleanup._locked does.
4. Very Low, submitGuard.mjs:45-48. A page submit is recorded only when its response arrives. A walk killed after the server accepted the submit but before the response arrives leaks that build. This is the accepted trade-off of round-2 finding 1; it is listed for the record, no change asked.

No path deletes an App. No prefix or glob selection. No secrets or local paths in the diff.
