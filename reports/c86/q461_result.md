REQ-461 FIXED scratch/c98_q461 4e2fbd9fa row was a process RULE (no code); earlier REQ-461-tagged commit fdf90932a is a different feature (FX-52) and did not record the rule. Added to CLAUDE.md live-walk section; repoLedger.test.js extended: fails on dev (pass 1 fail 1), passes after (3 files, 16 pass 0 fail incl. noCompanyNames). Closing grep: only CLAUDE.md section 3 holds walk rules. Notebook cmp and bundle: no diff.
NOT-WALKABLE: documentation rule, passing test is the proof. No App, job or alert created (D-33 nothing to delete).
DONE 4e2fbd9fa
