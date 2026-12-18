# c104w64 result (REQ-668, REQ-670, REQ-671)
Branch scratch/c98_c104w64 from origin/dev a02fed1a7. Lines added/removed so far: src 0/0, tests 0/0.
ON DEV (not redone, from reports/c86/ft13_result.md): REQ-668 49bf00075 (one page per use case) + b552257be (domain separator page and one-page summary); REQ-670 f13f73c84 (Filter rows by column removed from Implement data step) + fail-first cc249ead8; REQ-671 is a coordinator process rule (no code), its hand-over-table half is REQ-760-c27.
BUILD dry-run v1.6.2-rc.9 of a02fed1a7 built on worker, leak scan 0 hits; scratch App inspire-c98-c104w64 on my-gcp, existing catalog c98_wk8_inst (settings ~/rcset_c104w64.json on this Arclet).
INSTALL submitted: installer run 532476354854065 on my-gcp, App inspire-c98-c104w64.
NEXT: when the run ends SUCCESS, check health, wizard skipped, served asset hash; walk REQ-668/670/671 at 1440x900 and 1280x800 (walk scripts walk668.mjs, walk670.mjs via submit_walk.py, base /Workspace/..., '--'); then D-33 cleanup (delete App inspire-c98-c104w64) and DONE.
WAITING 532476354854065 my-gcp when it ends: verify install (health, wizard skipped, asset hash), then walk both viewports, then D-33 cleanup of App inspire-c98-c104w64
