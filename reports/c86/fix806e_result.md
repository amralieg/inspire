# fix806e (C70-DOCSINFO-REQ806, REQ-806)
Branch scratch/c86_fix806e (from fix/c86_fix806d 43d0f6624). Lines: src +0 -0, tests +0 -0 (no code change needed).

1. Embed: `python3 agent/app_shell/embed.py write` (from app/agent, after npm ci in app_shell/web) produced no diff; `embed.py check` says already current (app_shell.b64, 57 files). `node scripts/bundle-agent-notebook.mjs` leaves no diff; notebook cmp equal, 5896057 bytes (< 6,000,000). Nothing to commit but this report. (web/dist is git-ignored.)
2. B2 "Esc while making" lives in req525_docsThemeBackground.ui.test.mjs (not fx114GenerateDocsWizard). With the lazy GenerateDocsDialog: that file alone 8/8 pass (B2 Esc 11.4 s, B2 X 8.5 s); fx114GenerateDocsWizard alone 12/12 pass; all three docs files together (req525 + fx114Wizard + fx114DocValues, concurrency 3) 26/26 pass, B2 Esc 9.1 s.
   No race found: the Esc handler is inside GenerateDocsDialog and the test waits for the dialog to mount before sending Esc, so the lazy chunk cannot be missed. The fix806d failure (3-file run, then a 10 min timeout) did not reproduce in 3 runs; it fits machine load. Lazy dialog KEPT, no revert.
Not done: no new fail-first case (no defect found); CI 350354027246970 is the coordinator's proof.
DONE 679853212
