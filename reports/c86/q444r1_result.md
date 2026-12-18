REQ-444 FIXED-ON-DEV 92c9a45ed: the Results redesign (left nav Use cases default with the Domains tree under it, Overview with summary/figures/files) landed earlier in 6d2817afc, 123a5867d, d9864236a, 1ca2dc320. No code change on this branch.
Local proof: resultsNav, reviewNavRuns, req444ContractResultsAllRuns UI tests 20/20 pass on 92c9a45ed.
Live proof: PENDING. Scratch release v1.6.2-rc.9 (dry-run, from 92c9a45ed) built; first install run 588081046887277 failed (InspireTrustError: tag must be v1.6.2-rc.9, not -dry); retried as run 1078675980033540 for App inspire-c98-q444 on my-aws (folder c98q444, catalog amr_ali_cat, settings ~/rcset_q444.json, work ~/c98w/q444/it, venv ~/c98w/q444/it/venv).
Next: when the run ends SUCCESS, walk Results at 1440x900 and 1280x800 (lands on Use cases, Domains fold, Overview, Documents, URL view), 0 console errors, no 4xx/5xx, one screenshot per viewport; then delete App inspire-c98-q444 and the c98q444 workspace folder (D-33).
q444r1: installer run 1078675980033540 on my-aws ended INTERNAL_ERROR:FAILED; diagnosing.
WAITING diagnosis my-aws read run 1078675980033540 output
