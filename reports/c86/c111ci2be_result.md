FIXED 30b336bfc exactJsonSites: the backend reads agent JSON only through parseExactJson (agentPublish.js notebookInfo now uses parseExactJson)
FIXED 30b336bfc inspireSetup x6 (deploy removes older bundles, kept app compute started, SP volumes/CREATE MODEL, user scopes, builder SP, App env builder id): COMPUTE_WAIT_MINUTES was a tuple assignment the test loader cannot read; now four single assignments (same values)
FIXED 30b336bfc tabNames: three walk comments named the removed Results tab; now Review
FIXED 30b336bfc pluralText: walk593g3 and walk594h used page(s) and case(s); reworded
FIXED 30b336bfc showcaseRoutes: walk433 probed the score-refine routes REQ-523 removed; the walk is deleted (no reference to it anywhere)
FIXED a415b6374 repoRoot x2: report folders left the root on dev (passes locally)
STALE inspireOwnIdentity, req593ReadableTables, tableRelationships x2: they call sanitizeInspireNotebookJobParams with no 00_business_name; REQ-1478 (9fed84970, 19 Dec) deliberately refuses that with 400 and updated only inspireJobParams.test.js. The tests need the input '00_business_name' added; no assertion changes. Not edited (decided tests).
STALE inspireSetup "installer gives the app service principal volumes, CREATE MODEL and MANAGE...": expected PATCH list predates REQ-1476 (d21425490, 19 Dec), which adds mkdirs + get-status + CAN_MANAGE on the person's inspire_output after the assets grant; REQ-1476 has its own test (test_req1476_own_output_grant.py). Expected list needs those 3 calls appended. Not edited.
OPEN newest dev run 50558170512 also red on: notebook/size/embed/leak checks, frontend unit 2/6 and 4/6, python unit 7/10 and 9/10 (job logs unavailable until the run ends; outside the backend node suite).
Local: 22 tests in the touched files, 1 fail (the STALE inspireSetup one); node suites need GitHub CI per the serverless hold.
WAITING github-ci scratch/c98_c111ci2be on the pushed branch; next: read backend node suite and release gate results, record the rest
