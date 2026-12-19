FIXED pageFailure.test.mjs "a line the App fixed shows once at the top..." cause: ready marker [data-fixed-note] appears before the lazily loaded chart chunk draws the canvas, so the immediate canvas count returned 0 (flaky, failed ci_50490503240 and ci_50483148894 job 4/4, passed elsewhere); fix: wait for the card canvas before the unchanged assertion. Repro: delaying the chart asset 1.5 s fails without the wait, passes with it. Closing grep: every other canvas count() in test/ already waits.
D-1 Opus reviewer approved the one-line wait as altering no assertion, threshold or expected value.
CI: GitHub workflow_dispatch run 50514856831 on scratch/c98_cish at 0924ebb47, result pending
CI: GitHub workflow_dispatch run 50514856831 on scratch/c98_cish at 0924ebb47: job "app_shell web suite 4/4" = success (also app_shell web suite 1/4, 2/4, 3/4 success). Other red jobs in that run (notebook/size/embed/leak, backend node, frontend unit/browser, python unit 9/10, release gate) belong to other builders (cibe, cinb, cifeu, cibr) and are not worked here.
Created no Apps, jobs, alerts, dashboards or Genie spaces; no serverless run submitted.
cishr2 re-check: gh run view 50514856831 job "app_shell web suite 4/4" = success (1/4, 2/4, 3/4 also success); the run's overall failure comes from other builders' jobs. No code change in cishr2.
Created no Apps, jobs, alerts, dashboards or Genie spaces; no serverless run submitted.
DONE 0924ebb47
