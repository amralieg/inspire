REQ-1222 ALREADY-ON-DEV cfd6e555e (merged in 2af9e751d, REQ-1234 / REQ-585 R9) app/frontend/test/ui/signInReloadWizard.ui.test.mjs: pass 1 fail 0 on origin/dev febd13410; same test red (TimeoutError waiting for the Start wizard dialog) with apiClient.js and ChoosePage.jsx restored to cfd6e555e~1. noCompanyNames.test.js pass 11 fail 0.
REQ-1222 ON-DEV: duplicate of REQ-1234 (wizard closes on Next after the sign-in reload); no new code, no new test needed, no live walk (NOT-WALKED; REQ-1234 walked PASS at 1440x900 and 1280x800 on build v1.6.2-rc.9, run 330898730149147). No App, job, alert, dashboard or Genie space created (nothing to delete under D-33).
APP none (no code commit)
DONE 8575cdbe6
