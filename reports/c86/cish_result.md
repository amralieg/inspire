FIXED pageFailure.test.mjs "a line the App fixed shows once at the top..." cause: ready marker [data-fixed-note] appears before the lazily loaded chart chunk draws the canvas, so the immediate canvas count returned 0 (flaky, failed ci_50490503240 and ci_50483148894 job 4/4, passed elsewhere); fix: wait for the card canvas before the unchanged assertion. Repro: delaying the chart asset 1.5 s fails without the wait, passes with it. Closing grep: every other canvas count() in test/ already waits.
D-1 Opus reviewer approved the one-line wait as altering no assertion, threshold or expected value.
CI: pending (branch run to be read)
WAITING ci-run-pending
