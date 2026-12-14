REQ-590 FIXED backend: step-results returns first_use_case_at (firstUseCaseAt in app/backend/lib/runSummary.js); runSummary.test.js new test fails on dev (firstUseCaseAt undefined), passes after (5/5); noCompanyNames 9/9; notebook cmp and bundle clean. Commit f99de2c25f5c98dc8e8e55e08eb00995c69abb7f on lane/c70_feat590.
REQ-590 FIXED report reports/c70/req590_ttfuc.md: 31 v1.6.2 runs over 3 builds on my-gcp, my-aws, my-adp, my-uae, median 5.3 min run start to first use case (builds 5.45, 6.2, 5.15), run ids in the report.
REQ-590 BLOCKED older agent versions: none exist in the workspaces' job history (back to 2026-12-07), so 2 newest + 2 older versions is unknown for versions other than v1.6.2.
REQ-590 BLOCKED __inspire_step tables: Amr's user has no SELECT (App service principal owns them); no grant made, log lines used instead. Not done: no live UI walk (backend field only, no UI change).
DONE f99de2c25f5c98dc8e8e55e08eb00995c69abb7f
