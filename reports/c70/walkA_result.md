# walkA result (origin/dev 8674b5d57f919880271771457a8655f148db9019)
REQ-017 BLOCKED not walked: row exists (ledger.md:161) but its check needs a published MVP App; no install/walk was done in this session
REQ-102 BLOCKED not walked: row exists (ledger.md:29), state is LIVE-PASS f80540dd9, not DEV as the brief says
REQ-189 BLOCKED not walked: row exists (ledger.md:85), state is REOPENED, not DEV; needs a full E2E build run
REQ-431 BLOCKED no ledger row on origin/dev or origin/main (grep 0 hits); the live acceptance check is unknown
REQ-501 BLOCKED no ledger row on origin/dev or origin/main (0 hits)
REQ-506 BLOCKED no ledger row on origin/dev or origin/main (0 hits)
REQ-508 BLOCKED no ledger row on origin/dev or origin/main (0 hits)
REQ-515 BLOCKED no ledger row on origin/dev or origin/main (0 hits)
REQ-530 BLOCKED no ledger row on origin/dev or origin/main (0 hits)
REQ-574 BLOCKED no ledger row on origin/dev or origin/main (0 hits)
REQ-585 BLOCKED no ledger row on origin/dev or origin/main (0 hits)
REQ-620 BLOCKED no ledger row on origin/dev or origin/main (0 hits)
REQ-634 BLOCKED no ledger row on origin/dev or origin/main (0 hits)
Setup OK: clone done, my-gcp/my-aws/my-adp authenticate. No App was installed, so nothing was walked.
Needs from coordinator: the ledger text (ask and live check) for the 10 missing rows, and a decision on 017/102/189 (state mismatch).
BLOCKED 10 of 13 rows have no ledger row on dev; none walked (62b8ebf29)
