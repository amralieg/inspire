# c104w64r1 result (REQ-668, REQ-670, REQ-671), continues c104w64
ON DEV (not redone, from reports/c86/ft13_result.md): REQ-668 49bf00075 (one page per use case) + b552257be (domain separator page and one-page summary); REQ-670 f13f73c84 (Filter rows by column removed from Implement data step) + fail-first cc249ead8; REQ-671 is a coordinator process rule (no code), its hand-over-table half is REQ-760-c27.
BUILD dry-run v1.6.2-rc.9 of a02fed1a7 built on worker, leak scan 0 hits; scratch App inspire-c98-c104w64 on my-gcp, existing catalog c98_wk8_inst (settings ~/rcset_c104w64.json on this Arclet).
INSTALL submitted: installer run 532476354854065 on my-gcp, App inspire-c98-c104w64.
INSTALL run 532476354854065 TERMINATED:SUCCESS on my-gcp; App inspire-c98-c104w64 RUNNING, deployment SUCCEEDED, ACTIVE.
WALKS submitted on my-gcp: smoke 635051778180103; walk670 pending.
WAITING 635051778180103 my-gcp read smoke results (asset hash, console, 4xx), then walk670 results, then walk668/671, then D-33 cleanup of App inspire-c98-c104w64
