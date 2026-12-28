# cr600 result (REQ-600)

REQ-600 ALREADY-ON-DEV febd13410 (fix commits ef909f5eb Standard default and AI Enhanced opt-in, 9bceb54d2 same steps both paths, a8b4ccbc6 wizard regression). Tests, run locally on this dev tip: req649SameSteps.ui.test.mjs (2/2 pass), launchDiscovery.ui.test.mjs (3/3 pass), c43WizChoose.ui.test.mjs (2/2 pass) = 7 pass, 0 fail. They cover: Standard is the default and AI Enhanced is a plain opt-in; the Classify, Links, Filters, Domains and Review steps render identical DOM after "let me choose" and "let Inspire find"; More settings stays closed; Select all and Deselect all work. Also: noCompanyNames 11 pass, 0 fail; the agent notebook copies are cmp-identical; the bundle leaves no diff.
No code change: no app commit, so no "APP <sha>" line.
NOT-WALKED: no live walk (the row does not need one on an already-fixed dev, and the L-gen hard stop bars Preview, Readiness and MVP clicks).
Not covered by a test: the progress bar during Classify/Links/Domains and the domains-as-discovered display. Both are runtime behaviours that need a live run; they were not re-verified here.
Created assets (D-33): none (no App, job, alert, dashboard or Genie space).
Skipped: none.

DONE 6e39557d3
