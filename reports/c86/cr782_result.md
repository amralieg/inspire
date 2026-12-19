REQ-782 ON-DEV: ALREADY-ON-DEV 96a37bdde (formula, kind and total rows), 5f0491be9 (value dialog); dev tip 4490d0130. Tests green locally: app/frontend/test/c33Wz3Adjustments.test.mjs + req507WizardAnswers.test.mjs 11 pass 0 fail; app/backend/test/valueCasePlan.test.js 18 pass 0 fail (WZ1-A..E: amount adds, percent multiplies, order-independent, total rows, before_adjustments, yearly.adjustments); app/backend/test/noCompanyNames.test.js 11 pass 0 fail. Story and Edit panel covered by UI tests c33Wz6StoryAdjust and c33Wz3StepAdjustments (Playwright; not run here, no node_modules; coordinator CI).
REQ-782 NOT-WALKED (no code change; live proof not required for ALREADY-ON-DEV)
Created no Apps, jobs, alerts, dashboards or Genie spaces. No APP commit.
DONE 09d37af17
