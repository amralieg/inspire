# fix504b: C76-PRELAUNCH-504-100T (High), the pre-launch read check returned 504 on a 100-table pick

No earlier fix504 result was on origin (no scratch/c76_fix504 or scratch/c77_fix504 branch), so this started from the code.

## Root cause (with timings)
checkLaunchReads (app/backend/server.js) runs its stages one after another, and each stage grows with the table count:
1. Read plan (lib/ucReads.js readPlan): one UC GET per picked table, only 8 at a time (13 round trips for 100). Its tables, schemas, catalogs and files stages also ran in sequence.
2. Write guard (heldWrites): about 61 effective-permissions reads, 8 at a time (8 round trips). It only started after the read plan finished.
3. App access (sourceAccess): 100 policy reads, 16 at a time (7 round trips).

Fake workspace, 100 picked tables, POST /api/run/check:
| latency (REST / SQL) | before: check phase | after: check phase |
|---|---|---|
| 400 / 900 ms | ~11.3 s (read plan 0-5.2 s, write guard 5.2-8.5 s, policies 8.5-11.3 s) | ~3.7 s |
| 300 / 600 ms | ~8.5 s (read plan 0-3.7 s) | ~4.6 s (read plan 0.4 s; write guard overlaps it) |

Live on my-gcp, one UC table GET takes about 0.48 s (0.65 s including CLI spawn). 100 one after another took 66.5 s, 8 at a time 10.3 s. 64 at a time: 64 out of 64 answered 200 with no 429, in 5.0 s including CLI spawn. Under load the 13 + 8 + 7 round trips in sequence go past the 50 s raceLaunchCheck bound, which gives the 504.

## Fix
- lib/ucReads.js: picked tables are read 64 at a time (new TABLE_READS_AT_ONCE). 64 is under the 128-wide UC reads the policy pool already makes live with no 429. The tables, schemas, catalogs and files stages of readPlan now run together (Promise.all), and the results keep their positions.
- server.js checkLaunchReads: the write guard starts together with the read plan, on the picked scope. That answer is used only when the read plan keeps the scope as picked. When the plan narrows the scope (some tables skipped), the guard runs again on the narrowed scope. The refusal order is unchanged: dropped catalog, then read plan, then scope cap, then person read, then write guard, then App. Every refusal message is unchanged, and the user's pick is still what gets checked.
- Not changed, with reasons:
  - The sourceAccess policy reads stay 16 at a time. Decided test C38-C11r1r1-02 ("a 120-table check ... bounds concurrent policy reads", peak <= 16) failed when I widened them, so I reverted that change.
  - heldWrites stays 8 at a time: the workspace answers bursts with 429 (effBurst tests).
  - The schema and catalog listings stay 8 at a time: they are one call per schema, not per table.
  - The 3000 ms bar was not touched.

## Closing grep
`grep -nE "atMost\((SCHEMAS|TABLE)_AT_ONCE|mapLimit\([^,]+, 8|inPool\(tables, POLICY_PARALLEL" lib/ucReads.js lib/spCatalogs.js lib/sourceAccess.js`: the only per-table pools left are heldWrites (8, throttled) and sourceAccess policies (16, decided test). Per-table probe SQL was already chunked as UNION ALL statements (probeScopeTables, probeTables).

## Tests
- New: c37bRunCheck.test.js "C76-PRELAUNCH-504-100T: POST /api/run/check over 100 picked tables at 300 ms a call answers 200 inside a 7 s check bound, and still refuses". Before the fix it failed with 504 "did not finish checking ... within 6 seconds" (run at a 6 s bound); after the fix it passes. It also checks that every picked table is read once, that all 100 policies are read, and that a row-filter table still refuses.
- test/support/c23SecLaunch.js: launch() takes `env`.
- Local runs, all pass: c37bRunCheck, sec01_launch_gate, discoverAppAccess (25/25); c37bRunCheck, sourceAccessPolicyRead, req803RunCheckFixedWork (21/21); spIdentity, c49Req803R5Classify, launchDeadline (16/16); c24BLaunch, launchStalled, c50LaunchRouting (15/15); noCompanyNames (9/9). The notebooks are identical (cmp) and the bundler leaves no diff. Full CI on serverless is left to the coordinator.

## Lines
src +22 / -11 (ucReads.js +14/-7, server.js +8/-4); tests +19 / -2.

Skipped: nothing destructive was needed.

DONE 2119f8d0976e8959896a8a5fe0aecbaf70bd6efc
