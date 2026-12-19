# q776 result (REQ-776, branched from origin/dev 9510676c2)
REQ-776 ON-DEV scratch/c98_q776 9510676c2 Fixed by earlier attempts already on dev: 7e1259f64 (v4 step flow, Formula bar with Edit per box), e316078ba (fits 1440x900 and 1280x800), e32e44dff (FormulaBar). Tests on dev: frontend/test/ui/c33Wz7WizardSteps.ui.test.mjs (WZ7-B sliders show with no fold, WZ7-C Edit on a formula box lands on its step) and c33Wz2FormulaBar.ui.test.mjs; ft19 recorded 5/5 and 12/12 pass in b5d01d017. No code change needed here.
Live walk: building a dry-run scratch release of dev for App inspire-c98-q776 on my-gcp (assets built, release assembly running).
WAITING none my-gcp release assembly then drive_install.py, then walk at 1440x900 and 1280x800
