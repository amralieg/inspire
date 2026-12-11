# Asks for Amr (coordinator 49, 2026-12-08)

Every script shows the current grants, asks before it changes anything (`--yes` skips the prompt), and prints the grants after. Run each from the prompt with `! bash <path>`. The safety classifier refused these grants when an agent tried them, so they need you.

| Id | What it unblocks | Run |
|---|---|---|
| C47-CUJ-C-F02 | Build MVP on the walk data: T-E2E-04..06 and the CUJ-C Build walks. Grants READ METADATA on schema inspire_kinds_rc7.c47_walk to App inspire-rc2g-uae's SP 2b2934d4 (it has only SELECT today) | `! bash ~/workspace/inspire-ops/coord47/scripts/grant_app_read_metadata.sh` |
| C47-UPG-01 | The upgrade walk's seed step: lets walk SP inspire_test_nonadmin (7332c15d) run v1.6.0's notebook. Default `b`: CAN_RUN on folder 3043451910924308. Option `a`: CAN_MANAGE on App inspire-c47-upg. Option c: seed it yourself in the browser | `! bash ~/workspace/inspire-ops/coord47/scripts/grant_upg_seed.sh b` |
| C47-CUJ-A14 | Granted leg of the access-request CUJ. Creates a temp schema inspire_kinds_rc7.c47a_a14 with 3 rows, lets the walk SP send ONE access request to you, grants, walks, revokes, drops. Wait for my go: it needs a walk script that is still being pushed | `! bash ~/workspace/inspire-ops/coord47/scripts/cuj_a14_granted.sh` (on state/c47-cuj-a, copied here when ready) |
| REQ-758 | Walk persona service principals (secrets are piped, never printed) | `coord47/scripts/req758_walk_personas.sh` on state/c47-fix (copied here when reviewed) |
| REQ-640 / REQ-608 lanes | The req608Lane*.ui tests read `~/.claude/skills/ui-flow-review/probe.js`, a file from the ui-flow-review skill on your old Mac. It isn't on this Arclet or in either repo. Please put it at that path here (or say where it lives) | question |
| REQ-125 | Is anything wanted beyond the existing resizable split pane? | question |
| C47-CI-02 | Leak scan: the current scanner exists only as the GitHub secret LEAK_SCAN_PY. Answered earlier: advisory | none |

Done earlier: grant_upg_create_schema.sh (BUG-05, you ran it 12-07 20:10Z). grant_upg_walk_read.sh is optional.
