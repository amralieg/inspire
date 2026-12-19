# f199 result (REQ-199), branch scratch/c98_f199, base origin/dev 5936e0b6b
Case (a), already fixed on dev (e80ada8d6, ancestor of origin/dev): a rebuild vibe naming the Grouping ("Use Global grouping: fit one model for all groups") sets the planned Grouping to all, and the generated default follows. Proof: app/agent/tests/unit/rc2_vibe_grouping_status_test.py runs the real vibe router and status composer, 24 passed on this base (local venv, python -m pytest).
Walk: walks/walk_f199.mjs (1440x900 and 1280x800, console and 4xx/5xx capture, served hash check, asserts "Data groups: all records as one group" shown and the planned grouping not shown). Needs an EXISTING generated App rebuilt in place from a build with the vibe; no App assigned, so not run.
Checks: noCompanyNames 11 pass; both notebook copies identical (cmp); bundle-agent-notebook leaves no diff. No source changed.
REQ-199 FIXED e80ada8d6 test app/agent/tests/unit/rc2_vibe_grouping_status_test.py READY-TO-WALK
DONE 162476bd5
