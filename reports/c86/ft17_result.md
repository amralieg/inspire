# ft17 result (REQ-762 REQ-766 REQ-768 REQ-769 REQ-770)
Base origin/dev e098fb28f. No test was run and no code was changed: the clone waited about 7 min on a GitHub clone rate limit, and the session then went over its time budget. Commits below are leads from `git log --grep`, not proof.
REQ-762 BLOCKED not examined (umbrella ask: wizard defects, stability, Match route walks); likely NOT-CODE/umbrella, needs a verdict
REQ-766 BLOCKED not verified. Leads on dev: 6a3b85e2e (staged match + 0-10 score), fb3b38f8a, af2472ed9 (score carried on Accept), bbd008061 + e927ada52 (One by one Mark done), 7068d3775 (c59 ft06b tests). Still to do: run those tests, confirm the One-by-One path.
REQ-768 BLOCKED not verified. Leads: 78fc8f2b0 (no flat 1000000 default), 1da6dabb2 (goldens). Still to do: run the test from 78fc8f2b0; check AI is told record counts and data kinds.
REQ-769 BLOCKED not examined (value progress bar plus running-total box on All-at-once). First step: grep app/agent/agent/app_shell for the value progress UI and look for a test.
REQ-770 BLOCKED not verified. Leads: 3ce73fff2, 6960d7f51 (value Edit matches name Edit). Still to do: run the test for 6960d7f51.
Created, to delete: none (no App, job, alert, dashboard or Genie space).
Clone is at /home/amr.ali/c98w/ft17/repo on the Arclet and will not survive a stop.
BLOCKED time budget exhausted before any row was verified; next builder starts from the leads above
