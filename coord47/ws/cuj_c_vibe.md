# WS-CUJ-C topic vibe: C47-CUJ-C13, C14, C15

MVP use: I own the 2nd MVP listed in cuj_c_setup.md (none listed yet). I never touch the 1st (read-only reference) or the 3rd (lifecycle uninstalls it).

| Id | Item | Branch | SHA | Status | Evidence |
|---|---|---|---|---|---|
| C47-CUJ-C13 | Add column + remove page vibe, rebuild, unmet asks per ask | state/c47-cuj-c-vibe | see git log | BLOCKED: no built MVP | cuj_c_setup.md: builds PENDING; Build blocked by source refusal (preflight sources.ok=false, READ METADATA grant missing; rule 4 forbids GRANTs) |
| C47-CUJ-C14 | Versions list, roll back | state/c47-cuj-c-vibe | see git log | BLOCKED: needs MVP with 2+ versions | same |
| C47-CUJ-C15 | Keep-previous vibe, side App, Genie | state/c47-cuj-c-vibe | see git log | BLOCKED: same | same |

Script ready, node --check OK: coord47/walk/cuj_c/cujc_vibe.mjs (phases vibe | check | rollback; args --mvp NAME --ask --ask2 --previous keep|remove --to N). Not yet run live; selectors come from the product code and may need one adjustment pass on first run.
Rule 7: the vibe dialog (VibeFeatures.jsx) has no failure-email field; rebuildSpec (implementControl.js:982) carries schedule.failure_emails from the latest spec. Row V06 asserts it is empty. Wizard field is ImplementWizard.jsx:2306.
notify_audit: not run (no job created).
