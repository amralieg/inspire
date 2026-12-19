REQ-AUD-04 ON-DEV: the wizard checks table access at load and on entering every later step, so a mid-flow "oops" is shown up front. Data step notice with Request access and Leave them out (DataStep.jsx, lib/startWizard.js), re-asked on each step after Data (StartWizard.jsx useRunCheck), launch check stays the last guard (REQ-593e). Code commits on dev: 8536a68cc (Data step note, test fails on base), c58277a7f (check on every step after Data).
REQ-AUD-04 ALREADY-ON-DEV 43b998d47 app/frontend/test/ui/c33WizA1Start.ui.test.mjs + w71dAud04Late.ui.test.mjs: 11 tests, 11 pass, 0 fail (local node --test, 4 REQ-AUD-04 cases: unreadable shown before Classify, all readable shows no note, late-unreadable shown on next step, all readable stays quiet); noCompanyNames test pass.
APP none (no code change needed)
Live walk: NOT-WALKED (row is covered by UI tests; journey.mjs already probes [data-data-access-note]).
Created and not deleted: none (no App, job, alert, dashboard or Genie space created).
DONE 43b998d47
