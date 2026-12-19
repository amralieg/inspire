# cr537 result (REQ-537)

REQ-537 ALREADY-ON-DEV 7ac103eea, bbd008061 (both ancestors of origin/dev 43b998d47). Tests: app/agent/agent/app_shell/web/test/focus.test.mjs 13/13 pass, focusSpec.test.mjs 5/5 pass (node v24.22.1, branch base = origin/dev).
Coverage on dev: stepsOf returns 2 to 5 steps and rejects 1 or 6 (max 5 steps); modeOf and the One by one / all-records switch (Focus.jsx header buttons, FOCUS_MODE event); Ask Genie panel per step (step.ask in Focus.jsx); queue filter, order and cohort column from the focus spec; focus_defaults.json has a default spec for every technique kind (every kind of use case), validated by focusSpec.test.mjs.
focusJourney.test.mjs (click-through, needs playwright) not run: playwright is not installed here and no serverless node run is allowed (CI hold). NOT-WALKED.
No code change and no new test: existing tests cover the behaviour. No App, job, alert, dashboard or Genie space created.

DONE 43b998d47ca28f3c5ac4ec2680813cdedfa0e152
