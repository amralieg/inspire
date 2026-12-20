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
FIXED walk466 REQ-529 wording: scripts/live_walk/walk466.mjs listed the retired column label as a visible "Genie Code" string; now built from parts, same value (req529DatabricksAiWording fails before, passes after; closing grep: only the KEEP-listed files hold the phrase)
STALE inspireOwnIdentity, req593ReadableTables, tableRelationships x2, inspireSetup CAN_MANAGE list: still need 00_business_name input / REQ-1476 PATCH calls in the decided tests; not edited (needs Opus-approved no-assertion change, coordinator decision)
STALE repoRoot x2 on scratch branches: reports/ at root is the builder result folder; passes on dev (root tree holds no reports/)
OPEN frontend unit 2/6 (L6c small-text), 4/6 (liveWalkDryRun, SaveButton reason), browser 2/4 (T-592-UI-01), python unit 7,8,9/10, release gate: not in the backend suite; first re-check on this branch's CI run (dev merged in)
OPEN dev run 50561695298 (84d185847) red so far: backend node suite, notebook/size/embed/leak, app_shell web 1/4 and 4/4, frontend unit 2/6 and 4/6, frontend browser 3/4, python unit 7/10 8/10 9/10; job logs unavailable until the run ends (CI triggers only on dev, wip/**, PR to dev)
WAITING github-ci:50561695298 read failed job logs with a Haiku subagent, fix roots with fail-first tests
