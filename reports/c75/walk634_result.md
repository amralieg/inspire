# walk634 result (REQ-634, App inspire-w800-c74 on my-aws) - WIP, handed over at rollover D-22

Existing MVP (build job 1064750874996604, AI005UC007): App inspire-live-walk-finance and a Genie space exist; dashboard_id and alert_id are null and the preview wrote 0 rows. It was not built with Dashboard and Alert on, so a new MVP is needed.
No job of the App's service principal was running when checked. A PAT in a browser was declined; the walks use the serverless harness (walk SP) from scratch/c75_walkhigh2.

R01 BLOCKED generated App 1440x900: no MVP with Dashboard and Alert on exists yet; the App walk has not run. Script: app/scripts/live_walk/walk634_gen.mjs (T-APP-01..05).
R02 BLOCKED generated App 1280x800: same.
R03 BLOCKED dashboard 1440x900: no dashboard exists yet (dashboard_id null). The same script walks it with --dash ID --warehouse ID.
R04 BLOCKED dashboard 1280x800: same.
R05 BLOCKED alert exists and is scheduled: alert_id null; the script checks it with --alert ID, and its schedule check may need adjusting to the alerts API shape.

Serverless run 82485433573690 (walkgen_build.mjs, my-aws, results in the workspace folder walks634/build634_20261214T194232Z): finished rc=0 but printed MVP_NOT_STARTED. The script ticked Dashboard and Alert in the wizard, but the loop used up its 16 steps without reaching the "All Good, Build it Now" button (step15 still shows Next). The URL stayed on the review page. Console errors, page errors and 4xx/5xx were all empty.

Left to do:
1. Find why the wizard ran past step 15 in walkgen_build.mjs (read the step*.txt dumps in that folder) and raise the step limit or handle the blocking step.
2. Re-run it, wait for the build job, then read dashboard_id, alert_id and app_url from the implement table (session 1797266725431393350, AI005UC007).
3. Run walk634_gen.mjs through submit_walk.py with WALK_APP set to the generated App URL, and commit each row as it is walked.

Not worked on: R01-R05 walks, and any product fixes.

WIP 13951839a plus the commit holding this file
