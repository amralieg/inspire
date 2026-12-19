# m0875 result (REQ-0875)

REQ-0875 FAIL origin/dev 80ffe7d91, no code change on this branch. Not live-walked, no scratch App installed, nothing created so nothing to delete (D-33).

Per part of the row (builder cls5k2 report of 2026-12-13 16:19Z, 5,000-table scope):
- S12 Domains about 84 s: ALREADY FIXED on dev by fe593441f (join adjacency pairs a shared key only for FK-isolated tables; test a04_domain_graph_scale_test.py); merged b5ba7d2a5. Not re-measured live.
- Classify Next unlocks at 76.1 s desktop / 69.2 s laptop: STILL OPEN. The measurement (16:19Z) was taken after 2d28ddd25 (16:03Z, last Classify latency commit on dev), so the committed fixes (dd62fed26, d30212089, 2d28ddd25) did not bring it under the budget. No later commit on dev touches it (git log origin/dev --grep REQ-793 / cls5k).
- S09 over its 20 s row budget: STILL OPEN. The S09 budget is not defined anywhere in the repo (grep S09 finds only the bundled notebook base64 and the ledger row), so there is no acceptance test to make fail first.

Why no fix: the remaining time is live latency (run check, per-table model calls) that cannot be attributed to a code site without a profiled live 5,000-table walk. A guessed change would have no fail-first test. Next step for whoever picks this up: a live walk on a scratch App with timing per phase (run check answer, sort calls, Next unlock), then fix the dominant phase and add a test for it.

Not worked on: live walk, profiling, S09 budget definition.

BLOCKED REQ-0875 needs a profiled live 5,000-table walk and a defined S09 budget; no offline root cause
