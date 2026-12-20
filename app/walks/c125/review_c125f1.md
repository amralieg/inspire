# Review c125f1 (REQ-1534 High 1 of review_c124f5c) code 82372aeb04, result head bf3d85afed, vs scratch/c124f5 a006ad7eea

Verdict: APPROVE (High 1 closed; 2 Low, 1 Very Low left, none blocking)

## High 1: closed
- walk1469.mjs:44: a WAITING walk (not --keep, not --read-only) calls guard.handoff(target). That removes the target from the in-memory pending set and appends {..., kind:'handoff'} to the per-user ledger under the lock, without duplicates.
- walk1469.mjs:55-63: mayUninstall = !readOnly || guard.owns(target). A --read-only run on a target with no handoff row posts no uninstall; R03 shows NOT-RUN and the exit code stays 0. When a handed-off target is uninstalled, it is removed from the ledger (guard.release). A failed uninstall leaves the row, so a later follow-up can retry.
- No unlisted target is uninstalled. In --read-only mode, pending is never filled (no submit), so the guard's sweep has nothing. R03 is the only uninstall left and it is gated on the ledger. retryLedger skips handoff rows (submitGuard.mjs:123). The other walks (lifecycle, rowwalk) record only their own 2xx submits, unchanged since round 3.
- Every read-modify-write of the ledger (recordHandoff, hasHandoff, removeHandoff, the sweep's leak append, both halves of retryLedger) runs inside locked(). retryLedger now drops only the lines it cleared, so rows added during a retry stay. Round-3 Low 3 is closed as well.

## Tests (run here, node --test submitGuard.test.mjs; base = f98f4c1493 with the new test file)
- f98f4c1493: 8 pass, 3 FAIL: "--retry never uninstalls a handoff row", "--read-only on a session no WAITING run handed off posts NO uninstall", "a session handed off by a WAITING run is uninstalled by the --read-only follow-up and removed from the ledger".
- 82372aeb04: 11/11 pass. All 3 new tests fail before the change and pass after it. Confirmed.

## Findings
1. Low, submitGuard.mjs:37-39, a race when breaking a stale lock. Waiter B stats the lock and finds it stale. Waiter A unlinks the stale lock and creates a fresh one. B then unlinks A's fresh lock, and both hold the lock. This happens only after a holder died with the lock held for over 30 s. Every critical section is synchronous and lasts milliseconds, so a live holder never goes stale. Fix (optional): break a stale lock by renaming it to a unique name and creating it again, or write the holder's pid into the lock and break it only when that pid is gone.
2. Low, walk1469.mjs:55-56. A handed-off version that ends "failed" (not ready) is never uninstalled, and its handoff row stays forever: R03 needs /^ready/ and --retry skips handoffs. Failing scenario: a WAITING build later fails, and its partial assets plus the stale row stay. Fix: when a handed-off target reaches a terminal state, uninstall it, or else release the row.
3. Very Low, submitGuard.mjs:47 sameTarget compares every key, warehouse and database included. A follow-up started with a different warehouse id finds no handoff and leaves the version in place. This fails safe (no foreign uninstall); it is noted for the runbook.

## Hygiene
No names or local paths. No App deletes: the uninstall is the product's own route.
