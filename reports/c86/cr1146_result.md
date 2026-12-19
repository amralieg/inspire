REQ-1146 ALREADY-ON-DEV e9ef235e3 (ancestor of origin/dev 43b998d47): app/scripts/live_walk/test/walk634.test.mjs 24 pass / 0 fail on dev; with walk634.mjs restored to e9ef235e3~1 the REQ-1146 case fails (23 pass / 1 fail), so the test is red before the fix and green after.
REQ-1146 ON-DEV: root cause was the walk probe (T-DASH-01), not the agent: it ran dataset SQL with unbound :filter_N MULTI/RANGE parameters. The fix binds each parameter to its default (empty MULTI list, NULL range). The agent and its decided tests are unchanged, so no sentinel default and no decided-test edit were needed.
APP none (no code change needed)
NOT-WALKED: earlier branches report the MVP has no dashboard to walk. Nothing was created, so there is nothing to clean up under D-33.
DONE 0b1f14c63
